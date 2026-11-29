import Stripe from "https://esm.sh/stripe@14.0.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2?target=deno";

const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY");
const stripeWebhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
const supabaseUrl = Deno.env.get("SUPABASE_URL");
const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

if (!stripeSecretKey) throw new Error("Missing STRIPE_SECRET_KEY");
if (!stripeWebhookSecret) throw new Error("Missing STRIPE_WEBHOOK_SECRET");
if (!supabaseUrl) throw new Error("Missing SUPABASE_URL");
if (!supabaseServiceRoleKey) throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY");

const stripe = new Stripe(stripeSecretKey, {
  apiVersion: "2023-10-16",
});

const supabaseAdmin = createClient(
  supabaseUrl,
  supabaseServiceRoleKey
);

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
    },
  });

const normalizePlan = (value: unknown) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-");

const getPlanFromAmount = (
  amountTotal: number | null
): string | null => {
  switch (amountTotal) {
    case 29900:
      return "expert";

    case 200000:
      return "category-featured";

    case 500000:
      return "category-exclusive";

    default:
      return null;
  }
};

const determinePlan = (
  session: Stripe.Checkout.Session
): string | null => {
  /*
   * Support both the correctly named metadata
   * and the current Stripe metadata that has
   * an accidental leading space.
   */
  const metadataPlan =
    session.metadata?.plan_key ??
    session.metadata?.planKey ??
    session.metadata?.[" plan_key"] ??
    null;

  if (metadataPlan) {
    const normalized = normalizePlan(metadataPlan);

    if (
      normalized === "expert" ||
      normalized === "category-featured" ||
      normalized === "category-exclusive"
    ) {
      return normalized;
    }
  }

  /*
   * Fallback to the known monthly prices.
   * Stripe stores amounts in cents.
   */
  return getPlanFromAmount(session.amount_total ?? null);
};

const PREMIUM_PRICES: Record<string, {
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

async function verifyPremiumSession(sessionId: string) {
  const session =
    await stripe.checkout.sessions.retrieve(sessionId);

  const metadata = session.metadata;

  if (
    !session.livemode ||
    session.mode !== "subscription" ||
    !metadata?.premium_reservation_id ||
    !metadata.checkout_attempt_id ||
    !metadata.request_id ||
    !metadata.firm_id ||
    !metadata.user_id ||
    metadata.terms_version !== "epbl-membership-v1"
  ) {
    throw new Error("Invalid premium checkout metadata");
  }

  const price = PREMIUM_PRICES[metadata.plan_key];

  if (
    !price ||
    session.currency !== "usd" ||
    session.amount_total !== price.amount ||
    session.client_reference_id !== metadata.firm_id
  ) {
    throw new Error("Premium checkout pricing mismatch");
  }

  const { data: reservation, error } =
    await supabaseAdmin
      .from("premium_inventory_reservations")
      .select("*")
      .eq("id", metadata.premium_reservation_id)
      .single();

  if (
    error ||
    !reservation ||
    reservation.request_id !== metadata.request_id ||
    reservation.firm_id !== metadata.firm_id ||
    reservation.user_id !== metadata.user_id ||
    reservation.plan_key !== metadata.plan_key ||
    reservation.legal_market !== metadata.legal_market ||
    reservation.checkout_attempt_id !== metadata.checkout_attempt_id ||
    reservation.terms_version !== metadata.terms_version ||
    reservation.stripe_price_id !== price.id ||
    reservation.monthly_amount_cents !== price.amount ||
    (
      reservation.stripe_session_id !== null &&
      reservation.stripe_session_id !== session.id
    )
  ) {
    throw new Error("Premium reservation verification failed");
  }

  return {
    session,
    reservation,
    metadata,
    price,
  };
}

async function recordVerifiedPremiumSession(
  reservationId: string,
  attemptId: string,
  sessionId: string,
) {
  const { error } = await supabaseAdmin.rpc(
    "record_premium_checkout_session",
    {
      p_reservation_id: reservationId,
      p_attempt_id: attemptId,
      p_stripe_session_id: sessionId,
    },
  );

  if (error) {
    throw new Error(
      `Premium session recording failed: ${error.message}`
    );
  }
}

async function reconcilePaidPremiumSession(
  sessionId: string,
  expectedSubscriptionId?: string,
  requireCancelled = false,
) {
  const verified =
    await verifyPremiumSession(sessionId);

  const paidSession = verified.session;
  const reservation = verified.reservation;
  const metadata = verified.metadata;
  const price = verified.price;

  if (
    paidSession.status !== "complete" ||
    paidSession.payment_status !== "paid" ||
    !paidSession.customer ||
    !paidSession.subscription
  ) {
    throw new Error(
      "Premium checkout payment is not confirmed"
    );
  }

  const subscriptionId =
    typeof paidSession.subscription === "string"
      ? paidSession.subscription
      : paidSession.subscription.id;

  const customerId =
    typeof paidSession.customer === "string"
      ? paidSession.customer
      : paidSession.customer.id;

  if (expectedSubscriptionId && subscriptionId !== expectedSubscriptionId) {
    throw new Error("Premium cancellation subscription mismatch");
  }

  const subscription =
    await stripe.subscriptions.retrieve(
      subscriptionId
    );

  const subscriptionCustomer =
    typeof subscription.customer === "string"
      ? subscription.customer
      : subscription.customer.id;

  if (
    !subscription.livemode ||
    !["active", "past_due", "canceled"].includes(subscription.status) ||
    (requireCancelled && subscription.status !== "canceled") ||
    subscriptionCustomer !== customerId ||
    subscription.items.has_more ||
    subscription.items.data.length !== 1 ||
    subscription.items.data[0].price.id !== price.id ||
    subscription.items.data[0].price.unit_amount !== price.amount ||
    subscription.items.data[0].price.currency !== "usd" ||
    subscription.items.data[0].price.recurring?.interval !== "month" ||
    subscription.items.data[0].price.recurring?.interval_count !== 1 ||
    subscription.items.data[0].quantity !== 1 ||
    Object.entries(metadata).some(
      ([key, value]) =>
        subscription.metadata?.[key] !== value
    )
  ) {
    throw new Error(
      "Premium subscription requires billing review"
    );
  }

  const { error: activationError } =
    await supabaseAdmin.rpc(
      "reconcile_verified_premium_payment",
      {
        p_reservation_id: reservation.id,
        p_attempt_id:
          reservation.checkout_attempt_id,
        p_stripe_session_id: paidSession.id,
        p_stripe_customer_id: customerId,
        p_stripe_subscription_id: subscriptionId,
        p_stripe_price_id: price.id,
        p_paid_amount_cents:
          paidSession.amount_total,
        p_currency: paidSession.currency,
        p_firm_id: reservation.firm_id,
        p_user_id: reservation.user_id,
        p_subscription_status: subscription.status,
      },
    );

  if (activationError) {
    throw new Error(
      `Premium activation failed: ${activationError.message}`
    );
  }

  console.log(
    "Verified premium payment reconciled:",
    reservation.id,
    subscription.status,
  );
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      status: 200,
    });
  }

  if (req.method !== "POST") {
    return new Response(
      `Method ${req.method} not allowed`,
      {
        status: 405,
      }
    );
  }

  const signature =
    req.headers.get("stripe-signature");

  if (!signature) {
    return new Response(
      "Missing stripe-signature header",
      {
        status: 400,
      }
    );
  }

  const rawBody = await req.text();

  let event: Stripe.Event;

  try {
    event =
      await stripe.webhooks.constructEventAsync(
        rawBody,
        signature,
        stripeWebhookSecret
      );
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : String(error);

    console.error(
      "Stripe signature verification failed:",
      message
    );

    return new Response(
      `Webhook Error: ${message}`,
      {
        status: 400,
      }
    );
  }

  // Production must never process sandbox events.
  if (event.livemode !== true) {
    console.warn("Ignoring non-live Stripe event:", event.id);
    return jsonResponse({
      received: true,
      ignored: true,
      reason: "non_live_event",
    });
  }

  const eventId = event.id;
  const claimToken = crypto.randomUUID();

  try {
    const { data: claim, error: claimError } =
      await supabaseAdmin.rpc("claim_stripe_webhook_event", {
        p_event_id: eventId,
        p_event_type: event.type,
        p_payload: event,
        p_claim_token: claimToken,
      });

    if (claimError) {
      throw new Error(
        `Webhook claim failed: ${claimError.message}`
      );
    }

    if (claim === "duplicate") {
      return jsonResponse({
        received: true,
        duplicate: true,
      });
    }

    if (claim === "busy") {
      return jsonResponse({
        error: "Event is already being processed",
      }, 503);
    }

    if (claim !== "claimed") {
      throw new Error("Unexpected webhook claim result");
    }

    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const session =
          event.data.object as Stripe.Checkout.Session;

        // Never activate membership before payment succeeds.
        if (session.payment_status !== "paid") {
          console.log("Checkout awaiting payment:", session.id);
          break;
        }

        if (
          session.mode !== "subscription" ||
          !session.customer ||
          !session.subscription
        ) {
          throw new Error(
            "Invalid paid subscription checkout session"
          );
        }

        if (
          session.metadata?.premium_reservation_id ||
          determinePlan(session) === "category-featured" ||
          determinePlan(session) === "category-exclusive"
        ) {
          await reconcilePaidPremiumSession(session.id);
          break;
        }

        const firmId =
          session.client_reference_id;

        if (!firmId) {
          throw new Error(
            "Missing session.client_reference_id"
          );
        }

        const planKey =
          determinePlan(session);

        if (!planKey) {
          throw new Error(
            `Unable to determine plan from checkout. amount_total=${session.amount_total}`
          );
        }

        const subscriptionId =
          typeof session.subscription === "string"
            ? session.subscription
            : session.subscription.id;

        const customerId =
          typeof session.customer === "string"
            ? session.customer
            : session.customer.id;

        const currentSubscription =
          await stripe.subscriptions.retrieve(subscriptionId);

        const currentCustomerId =
          typeof currentSubscription.customer === "string"
            ? currentSubscription.customer
            : currentSubscription.customer.id;

        if (
          !currentSubscription.livemode ||
          currentCustomerId !== customerId
        ) {
          throw new Error("Subscription ownership mismatch");
        }

        if (
          currentSubscription.status === "canceled" ||
          currentSubscription.status === "incomplete_expired"
        ) {
          console.log("Ignoring obsolete checkout:", session.id);
          break;
        }

        if (
          currentSubscription.status !== "active" &&
          currentSubscription.status !== "past_due"
        ) {
          throw new Error("Subscription requires billing review");
        }

        if (
          planKey === "expert" &&
          (
            currentSubscription.items.has_more ||
            currentSubscription.items.data.length !== 1 ||
            currentSubscription.items.data[0].price.id !==
              "price_1TXOu8C9X7qoxVlJLgqLVvfH" ||
            currentSubscription.items.data[0].quantity !== 1
          )
        ) {
          throw new Error("Unexpected Expert subscription price");
        }

        const { data: currentFirm, error: lookupError } =
          await supabaseAdmin
            .from("firms")
            .select("id, user_id, plan, plan_key, is_featured, is_exclusive, stripe_subscription_id")
            .eq("id", firmId)
            .single();

        if (lookupError || !currentFirm) {
          throw new Error("Unable to verify firm membership");
        }

        if (String(planKey) !== "expert") {
          throw new Error("Only Expert supports automated checkout");
        }

        if (
          !currentFirm.user_id ||
          session.metadata?.user_id !== currentFirm.user_id ||
          session.metadata?.firm_id !== firmId ||
          !session.metadata?.checkout_attempt_id
        ) {
          throw new Error("Checkout ownership metadata mismatch");
        }

        const { data: reservation, error: reservationError } =
          await supabaseAdmin
            .from("stripe_checkout_attempts")
            .select("firm_id, user_id, attempt_id, stripe_session_id")
            .eq("firm_id", firmId)
            .maybeSingle();

        if (
          reservationError ||
          !reservation ||
          reservation.user_id !== currentFirm.user_id ||
          reservation.attempt_id !== session.metadata.checkout_attempt_id ||
          reservation.stripe_session_id !== session.id
        ) {
          throw new Error("Checkout reservation verification failed");
        }

        if (currentFirm.stripe_subscription_id === subscriptionId) {
          break;
        }

        const isFree = (value: unknown) =>
          ["", "free", "basic"].includes(normalizePlan(value));

        if (
          currentFirm.stripe_subscription_id ||
          !isFree(currentFirm.plan) ||
          !isFree(currentFirm.plan_key) ||
          currentFirm.is_featured ||
          currentFirm.is_exclusive
        ) {
          throw new Error("Existing membership requires billing review");
        }

        console.log(
          "Activating plan:",
          planKey,
          "for firm:",
          firmId
        );

        /*
         * IMPORTANT:
         * Only update columns that actually
         * exist in your firms table.
         */
        const {
          data: updatedFirm,
          error: firmUpdateError,
        } = await supabaseAdmin
          .from("firms")
          .update({
            plan: planKey,
            plan_key: planKey,
            payment_status: currentSubscription.status === "past_due" ? "past_due" : "paid",

            stripe_customer_id:
              typeof session.customer === "string"
                ? session.customer
                : session.customer?.id ?? null,

            stripe_subscription_id:
              typeof session.subscription === "string"
                ? session.subscription
                : session.subscription?.id ?? null,

            is_featured:
              planKey === "category-featured",

            is_exclusive:
              planKey === "category-exclusive",
          })
          .eq("id", firmId)
          .is("stripe_subscription_id", null)
          .filter("plan", currentFirm.plan == null ? "is" : "eq", currentFirm.plan ?? "null")
          .filter("plan_key", currentFirm.plan_key == null ? "is" : "eq", currentFirm.plan_key ?? "null")
          .filter("user_id", currentFirm.user_id == null ? "is" : "eq", currentFirm.user_id ?? "null")
          .filter("is_featured", currentFirm.is_featured == null ? "is" : "eq", currentFirm.is_featured ?? "null")
          .filter("is_exclusive", currentFirm.is_exclusive == null ? "is" : "eq", currentFirm.is_exclusive ?? "null")
          .select(
            "id, name, plan, plan_key, payment_status, is_featured, is_exclusive, stripe_customer_id, stripe_subscription_id"
          )
          .maybeSingle();

        if (firmUpdateError) {
          throw new Error(
            `Firm update failed: ${firmUpdateError.message}`
          );
        }

        if (!updatedFirm) {
          throw new Error(
            `No firm found for ID ${firmId}`
          );
        }

        console.log(
          "Firm subscription activated:",
          updatedFirm
        );

        break;
      }

      case "checkout.session.expired": {
        const eventSession =
          event.data.object as Stripe.Checkout.Session;

        if (!eventSession.metadata?.premium_reservation_id) {
          break;
        }

        const {
          session,
          reservation,
        } = await verifyPremiumSession(eventSession.id);

        if (
          session.status !== "expired" ||
          session.payment_status !== "unpaid" ||
          session.subscription
        ) {
          throw new Error(
            "Premium checkout cannot safely be released"
          );
        }

        if (
          reservation.status === "released" &&
          reservation.release_reason === "checkout_expired" &&
          reservation.stripe_session_id === session.id
        ) {
          break;
        }

        await recordVerifiedPremiumSession(
          reservation.id,
          reservation.checkout_attempt_id,
          session.id,
        );

        const { error } = await supabaseAdmin.rpc(
          "release_expired_premium_checkout",
          {
            p_reservation_id: reservation.id,
            p_attempt_id:
              reservation.checkout_attempt_id,
            p_stripe_session_id: session.id,
          },
        );

        if (error) {
          throw new Error(
            `Premium checkout release failed: ${error.message}`
          );
        }

        break;
      }

      case "invoice.paid":
      case "invoice.payment_failed":
      case "customer.subscription.updated": {
        let subscriptionId: string | null = null;

        if (event.type === "customer.subscription.updated") {
          const subscription =
            event.data.object as Stripe.Subscription;

          subscriptionId = subscription.id;
        } else {
          const eventInvoice =
            event.data.object as Stripe.Invoice;

          // Retrieve using our configured Stripe API version.
          const invoice =
            await stripe.invoices.retrieve(eventInvoice.id);

          subscriptionId =
            typeof invoice.subscription === "string"
              ? invoice.subscription
              : invoice.subscription?.id ?? null;
        }

        if (!subscriptionId) {
          break;
        }

        const { data: firm, error: lookupError } =
          await supabaseAdmin
            .from("firms")
            .select("id, stripe_customer_id")
            .eq("stripe_subscription_id", subscriptionId)
            .maybeSingle();

        if (lookupError) {
          throw new Error(
            `Billing lookup failed: ${lookupError.message}`
          );
        }

        // Do not modify unconnected or manual placements.
        if (!firm) {
          break;
        }

        // Retrieve current state to reduce stale-event risks.
        const subscription =
          await stripe.subscriptions.retrieve(subscriptionId, {
            expand: ["latest_invoice"],
          });

        const customerId =
          typeof subscription.customer === "string"
            ? subscription.customer
            : subscription.customer.id;

        if (
          !subscription.livemode ||
          customerId !== firm.stripe_customer_id
        ) {
          throw new Error("Billing account mismatch");
        }

        let paymentStatus: string | null = null;

        const latestInvoice =
          typeof subscription.latest_invoice === "object"
            ? subscription.latest_invoice
            : null;

        if (
          subscription.status === "past_due" ||
          subscription.status === "unpaid"
        ) {
          paymentStatus = "past_due";
        } else if (subscription.status === "active") {
          if (latestInvoice?.status === "paid") {
            paymentStatus = "paid";
          } else if (
            latestInvoice?.status === "open" &&
            latestInvoice.attempted &&
            latestInvoice.attempt_count > 0 &&
            event.type === "invoice.payment_failed" &&
            latestInvoice.id === event.data.object.id
          ) {
            paymentStatus = "past_due";
          }
        }

        if (paymentStatus) {
          const { error: updateError } =
            await supabaseAdmin
              .from("firms")
              .update({
                payment_status: paymentStatus,
              })
              .eq("id", firm.id)
              .eq("stripe_subscription_id", subscriptionId)
              .eq("stripe_customer_id", customerId);

          if (updateError) {
            throw new Error(
              `Billing status update failed: ${updateError.message}`
            );
          }

          console.log(
            "Subscription payment status synchronized:",
            subscriptionId,
            paymentStatus
          );
        }

        break;
      }

      case "customer.subscription.deleted": {
        const subscription =
          event.data.object as Stripe.Subscription;

        const { data: premium, error: premiumError } =
          await supabaseAdmin
            .from("premium_inventory_reservations")
            .select("*")
            .eq(
              "stripe_subscription_id",
              subscription.id
            )
            .maybeSingle();

        if (premiumError) {
          throw new Error(
            `Premium cancellation lookup failed: ${premiumError.message}`
          );
        }

        if (premium) {
          const current =
            await stripe.subscriptions.retrieve(
              subscription.id
            );

          const customerId =
            typeof current.customer === "string"
              ? current.customer
              : current.customer.id;

          if (
            !current.livemode ||
            current.status !== "canceled" ||
            current.metadata?.premium_reservation_id !== premium.id ||
            current.metadata?.firm_id !== premium.firm_id ||
            current.metadata?.user_id !== premium.user_id
          ) {
            throw new Error(
              "Premium cancellation verification failed"
            );
          }

          const { error } = await supabaseAdmin.rpc(
            "release_cancelled_premium_membership",
            {
              p_stripe_subscription_id: current.id,
              p_stripe_customer_id: customerId,
            },
          );

          if (error) {
            throw new Error(
              `Premium cancellation failed: ${error.message}`
            );
          }

          break;
        }

        if (subscription.metadata?.premium_reservation_id) {
          // A subscription may be canceled before its checkout event is
          // delivered. Verify the original paid session before reconciliation.
          const sessions = await stripe.checkout.sessions.list({
            subscription: subscription.id,
            limit: 2,
          });

          if (sessions.has_more || sessions.data.length !== 1) {
            throw new Error("Premium cancellation checkout requires review");
          }

          await reconcilePaidPremiumSession(
            sessions.data[0].id,
            subscription.id,
            true,
          );
          break;
        }

        const {
          data: canceledFirm,
          error: cancellationError,
        } = await supabaseAdmin
          .from("firms")
          .update({
            plan: "free",
            plan_key: "free",
            payment_status: "canceled",
            is_featured: false,
            is_exclusive: false,
            stripe_subscription_id: null,
          })
          .eq(
            "stripe_subscription_id",
            subscription.id
          )
          .select(
            "id, name, plan, plan_key, payment_status"
          )
          .maybeSingle();

        if (cancellationError) {
          throw new Error(
            `Subscription cancellation update failed: ${cancellationError.message}`
          );
        }

        if (!canceledFirm) {
          console.log(
            "Subscription already disconnected or not linked:",
            subscription.id
          );
          break;
        }

        console.log(
          "Firm subscription canceled:",
          canceledFirm
        );

        break;
      }

      default:
        console.log(
          "Ignoring event type:",
          event.type
        );
    }

    const { data: completedEvent, error: successError } =
      await supabaseAdmin
        .from("stripe_webhook_events")
        .update({
          status: "succeeded",
          processed_at:
            new Date().toISOString(),
        })
        .eq("stripe_event_id", eventId)
        .eq("processing_token", claimToken)
        .eq("status", "processing")
        .select("stripe_event_id")
        .maybeSingle();

    if (!completedEvent && !successError) {
      throw new Error("Webhook claim was lost");
    }

    if (successError) {
      throw new Error(
        `Could not mark event succeeded: ${successError.message}`
      );
    }

    return jsonResponse({
      received: true,
      event: event.type,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : String(error);

    console.error(
      "Webhook processing failed:",
      message
    );

    await supabaseAdmin
      .from("stripe_webhook_events")
      .update({
        status: "failed",
        processed_at:
          new Date().toISOString(),
      })
      .eq("stripe_event_id", eventId)
      .eq("processing_token", claimToken)
      .eq("status", "processing");

    return jsonResponse(
      {
        error:
          "Webhook processing failed",
        details: message,
      },
      500
    );
  }
});
