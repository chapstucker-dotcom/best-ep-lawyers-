import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import Stripe from "npm:stripe@14.25.0";
import { createClient } from "npm:@supabase/supabase-js@2";

const STRIPE_SECRET_KEY = Deno.env.get("STRIPE_SECRET_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");
const SUPABASE_SERVICE_ROLE_KEY =
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

const SITE_URL = "https://www.elpasosbestlawyers.com";
const TERMS_VERSION = "epbl-membership-v1";
const PREMIUM_CHECKOUT_ENABLED =
  Deno.env.get("EPBL_PREMIUM_CHECKOUT_ENABLED") === "true";

const PRICES: Record<string, {
  id: string;
  amount: number;
}> = {
  "category-featured": {
    id: "price_1TXOwgC9X7qoxVlJzWcxLiaG",
    amount: 200000,
  },
  "category-exclusive": {
    id: "price_1TXOxsC9X7qoxVlJpIvRQzO4",
    amount: 500000,
  },
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function respond(
  payload: unknown,
  status: number
): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: corsHeaders,
    });
  }

  if (req.method !== "POST") {
    return respond({
      error: "Method not allowed",
    }, 405);
  }

  try {
    if (!PREMIUM_CHECKOUT_ENABLED) {
      return respond({
        error: "Premium purchasing is temporarily unavailable",
      }, 503);
    }

    if (
      !STRIPE_SECRET_KEY ||
      !/^(sk|rk)_live_/.test(STRIPE_SECRET_KEY) ||
      !SUPABASE_URL ||
      !SUPABASE_ANON_KEY ||
      !SUPABASE_SERVICE_ROLE_KEY
    ) {
      return respond({
        error: "Checkout service is unavailable",
      }, 500);
    }

    const token = (
      req.headers.get("Authorization") || ""
    ).match(/^Bearer\s+(.+)$/i)?.[1];

    if (!token) {
      return respond({
        error: "Authentication required",
      }, 401);
    }

    const authClient = createClient(
      SUPABASE_URL,
      SUPABASE_ANON_KEY,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      },
    );

    const {
      data: authData,
      error: authError,
    } = await authClient.auth.getUser(token);

    if (authError || !authData.user) {
      return respond({
        error: "Invalid or expired login",
      }, 401);
    }

    let body;

    try {
      body = await req.json();
    } catch {
      return respond({
        error: "Invalid checkout request",
      }, 400);
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      typeof body.requestId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
        .test(body.requestId)
    ) {
      return respond({
        error: "Invalid membership request",
      }, 400);
    }

    if (
      body.termsVersion !== TERMS_VERSION ||
      body.termsAccepted !== true
    ) {
      return respond({
        error: "Current membership terms must be accepted",
      }, 400);
    }

    const admin = createClient(
      SUPABASE_URL,
      SUPABASE_SERVICE_ROLE_KEY,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      },
    );

    const {
      data: reservation,
      error: reservationError,
    } = await admin.rpc("begin_premium_checkout", {
      p_request_id: body.requestId,
      p_user_id: authData.user.id,
      p_terms_version: TERMS_VERSION,
      p_terms_accepted: true,
    });

    if (reservationError || !reservation) {
      console.error(
        "Premium authorization rejected",
        reservationError?.message,
      );

      return respond({
        error: "An eligible availability approval is required",
      }, 409);
    }

    const price = PRICES[reservation.plan_key];

    if (
      !price ||
      reservation.stripe_price_id !== price.id ||
      reservation.monthly_amount_cents !== price.amount ||
      reservation.user_id !== authData.user.id ||
      reservation.request_id !== body.requestId ||
      reservation.terms_version !== TERMS_VERSION ||
      !reservation.checkout_attempt_id ||
      !reservation.reservation_id ||
      !reservation.firm_id
    ) {
      throw new Error(
        "Approved checkout details failed verification"
      );
    }

    const stripe = new Stripe(
      STRIPE_SECRET_KEY,
      {
        apiVersion: "2023-10-16",
      },
    );

    const metadata = {
      firm_id: reservation.firm_id,
      user_id: authData.user.id,
      plan_key: reservation.plan_key,
      legal_market: reservation.legal_market,
      premium_reservation_id:
        reservation.reservation_id,
      request_id: reservation.request_id,
      checkout_attempt_id:
        reservation.checkout_attempt_id,
      terms_version: TERMS_VERSION,
    };

    let session: Stripe.Checkout.Session;

    if (reservation.stripe_session_id) {

      session = await stripe.checkout.sessions.retrieve(
        reservation.stripe_session_id
      );

    } else {

      const startedAt = Date.parse(
        reservation.checkout_started_at
      );

      const age = Date.now() - startedAt;

      if (
        !Number.isFinite(age) ||
        age < 0 ||
        age >= 23 * 60 * 60 * 1000
      ) {
        return respond({
          error: "Previous checkout requires billing reconciliation",
        }, 409);
      }

      // Fixed expiration keeps retry parameters identical.
      const expiresAt =
        Math.floor(startedAt / 1000) + 7200;

      session = await stripe.checkout.sessions.create(
        {
          mode: "subscription",
          payment_method_types: ["card"],
          line_items: [
            {
              price: price.id,
              quantity: 1,
            },
          ],
          allow_promotion_codes: false,
          expires_at: expiresAt,
          client_reference_id: reservation.firm_id,
          success_url:
            `${SITE_URL}/dashboard?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
          cancel_url:
            `${SITE_URL}/dashboard?checkout=canceled`,
          metadata,
          subscription_data: {
            metadata,
          },
        },
        {
          idempotencyKey:
            `epbl-premium-${reservation.checkout_attempt_id}`,
        },
      );

      session = await stripe.checkout.sessions.retrieve(
        session.id
      );
    }

    if (
      !session.livemode ||
      session.mode !== "subscription" ||
      session.client_reference_id !== reservation.firm_id ||
      session.currency !== "usd" ||
      session.amount_total !== price.amount ||
      Object.entries(metadata).some(
        ([key, value]) =>
          session.metadata?.[key] !== value
      )
    ) {
      throw new Error(
        "Stripe session failed approved membership verification"
      );
    }

    const {
      error: recordingError,
    } = await admin.rpc(
      "record_premium_checkout_session",
      {
        p_reservation_id:
          reservation.reservation_id,
        p_attempt_id:
          reservation.checkout_attempt_id,
        p_stripe_session_id: session.id,
      },
    );

    if (recordingError) {
      throw new Error(
        "Unable to record premium checkout"
      );
    }

    if (
      session.status === "open" &&
      session.payment_status === "unpaid" &&
      session.url
    ) {
      return respond({
        url: session.url,
      }, 200);
    }

    if (
      session.status === "expired" &&
      session.payment_status === "unpaid" &&
      !session.subscription
    ) {
      const { error: releaseError } =
        await admin.rpc(
          "release_expired_premium_checkout",
          {
            p_reservation_id:
              reservation.reservation_id,
            p_attempt_id:
              reservation.checkout_attempt_id,
            p_stripe_session_id: session.id,
          },
        );

      if (releaseError) {
        throw new Error(
          "Expired checkout requires reconciliation"
        );
      }

      return respond({
        error: "Checkout expired. Request availability again.",
      }, 409);
    }

    return respond({
      error: "Checkout has completed or requires payment verification",
    }, 409);

  } catch (error) {
    console.error(
      "Premium checkout failed",
      error instanceof Error
        ? error.message
        : "Unexpected error",
    );

    return respond({
      error: "Unable to start premium checkout",
    }, 500);
  }
});