import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type PlanRequest = {
  id: string;
  firm_id: string;
  firm_name: string;
  current_plan: string;
  requested_plan: string;
  legal_market: string | null;
  status: string;
  created_at: string;
};

type PremiumReservation = {
  request_id: string;
  firm_id: string;
  plan_key: string;
  legal_market: string;
  monthly_amount_cents: number;
  status: string;
  expires_at: string;
  terms_accepted: boolean;
};

const labels: Record<string, string> = {
  free: "Free Listing",
  expert: "Expert",
  "category-featured": "Category Featured",
  "category-exclusive": "Category Exclusive",
};

const reservationLabels: Record<string, string> = {
  approved: "Availability approved - awaiting purchase",
  approval_expired: "Availability approval expired",
  checkout_pending: "Checkout initiated - awaiting verification",
  active: "Paid membership active",
  released: "Reservation released",
};

const isPremium = (plan: string) =>
  ["category-featured", "category-exclusive"].includes(plan);

export default function PlanChangeRequestsAdmin() {
  const [requests, setRequests] = useState<PlanRequest[]>([]);
  const [reservations, setReservations] =
    useState<PremiumReservation[]>([]);

  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const refresh = async () => {
    if (!supabase) return;

    setLoading(true);
    setError("");

    try {
      const [requestResult, inventoryResult] =
        await Promise.all([
          supabase.rpc(
            "get_firm_plan_change_requests",
            { p_firm_id: null }
          ),
          supabase.rpc(
            "get_premium_reservation_status",
            { p_firm_id: null }
          ),
        ]);

      if (requestResult.error) throw requestResult.error;
      if (inventoryResult.error) throw inventoryResult.error;

      setRequests(requestResult.data || []);
      setReservations(inventoryResult.data || []);

    } catch (error) {
      setError(
        (error as { message?: string }).message ||
        "Unable to load membership requests."
      );

      setRequests([]);
      setReservations([]);

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  const resolve = async (
    request: PlanRequest,
    status: "completed" | "declined"
  ) => {
    if (!supabase || working || loading) return;

    const approvingPremium =
      status === "completed" &&
      isPremium(request.requested_plan);

    const applyingFree =
      status === "completed" &&
      request.requested_plan === "free";

    const applyingPaid =
      status === "completed" &&
      request.requested_plan === "expert";

    let paymentReference = "";
    let paymentAmountCents = 0;

    setError("");
    setNotice("");

    if (
      status === "completed" &&
      !applyingFree &&
      !applyingPaid &&
      !approvingPremium
    ) {
      setError("Unsupported membership change.");
      return;
    }

    if (applyingPaid) {
      const reference = window.prompt(
        "Enter the independently verified payment or receipt reference. Do not enter card or bank account details."
      );

      if (reference === null) return;

      paymentReference = reference.trim();

      if (
        paymentReference.length < 5 ||
        paymentReference.length > 200
      ) {
        setError("A valid payment reference is required.");
        return;
      }

      const amount = window.prompt(
        "Enter the verified payment amount in USD. Required: $299.00"
      );

      if (amount === null) return;

      if (!/^\d+(\.\d{1,2})?$/.test(amount.trim())) {
        setError("Enter a valid dollar amount.");
        return;
      }

      paymentAmountCents =
        Math.round(Number(amount) * 100);

      if (paymentAmountCents !== 29900) {
        setError("Payment amount does not match Expert pricing.");
        return;
      }
    }

    const premiumAmount =
      request.requested_plan === "category-exclusive"
        ? "$5,000"
        : "$2,000";

    const message = approvingPremium
      ? `Approve ${labels[request.requested_plan]} availability for ${request.firm_name} at ${premiumAmount}/month? This reserves commercial inventory for 48 hours. The firm's membership will not change until verified payment.`
      : applyingFree
        ? "Approve this Free downgrade? Confirm that all billing and contractual obligations have been resolved. This immediately removes premium placement benefits while preserving the firm profile."
        : applyingPaid
          ? `Activate Expert membership for ${request.firm_name}? Confirm that payment has been independently verified and existing contractual obligations have been resolved. This action does not collect payment or establish recurring billing.`
          : "Decline this membership change request?";

    if (!window.confirm(message)) return;

    setWorking(true);

    try {
      const { data, error } = approvingPremium
        ? await supabase.rpc(
            "approve_premium_availability",
            { p_request_id: request.id }
          )
        : applyingFree
          ? await supabase.rpc(
              "apply_free_plan_change",
              {
                p_request_id: request.id,
                p_billing_confirmed: true,
              }
            )
          : applyingPaid
            ? await supabase.rpc(
                "apply_paid_plan_change",
                {
                  p_request_id: request.id,
                  p_payment_reference: paymentReference,
                  p_payment_amount_cents: paymentAmountCents,
                  p_payment_confirmed: true,
                }
              )
            : await supabase.rpc(
                "resolve_firm_plan_change_request",
                {
                  p_request_id: request.id,
                  p_status: status,
                }
              );

      if (error) throw error;

      if (!data) {
        throw new Error("Request resolution was not confirmed.");
      }

      await refresh();

      setNotice(
        approvingPremium
          ? "Availability approved. Inventory reserved. No payment collected."
          : "Membership request updated."
      );

    } catch (error) {
      setError(
        (error as { message?: string }).message ||
        "Unable to resolve request."
      );

    } finally {
      setWorking(false);
    }
  };

  const pending = requests.filter(
    (request) => request.status === "pending"
  );

  return (
    <section className="mb-10 rounded-2xl border border-teal-400/30 bg-slate-900 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold text-teal-300">
          Membership Plan Requests
        </h2>

        <button
          type="button"
          disabled={loading || working}
          onClick={() => void refresh()}
          className="rounded-lg border border-slate-500 px-4 py-2 text-sm"
        >
          Refresh
        </button>
      </div>

      <p className="mt-2 text-sm text-slate-300">
        Review membership changes and premium availability.
        Featured and Exclusive approvals reserve commercial
        inventory without collecting payment. Membership
        activation requires verified Stripe payment.
      </p>

      {error && (
        <p role="alert" className="mt-4 text-red-300">
          {error}
        </p>
      )}

      {notice && (
        <p role="status" className="mt-4 text-teal-300">
          {notice}
        </p>
      )}

      {loading ? (
        <p className="mt-4">Loading requests...</p>
      ) : (
        <>
          <p className="mt-4 font-semibold">
            Pending requests: {pending.length}
          </p>

          {pending.length === 0 && !error && (
            <p className="mt-2 text-slate-400">
              No pending plan changes.
            </p>
          )}

          <div className="mt-4 space-y-4">
            {requests.map((request) => {
              const premium =
                isPremium(request.requested_plan);

              const reservation = reservations.find(
                (item) => item.request_id === request.id
              );

              const checkoutProtected =
                reservation?.status === "checkout_pending" ||
                reservation?.status === "active";

              const approvalExists =
                premium && Boolean(reservation);

              return (
                <article
                  key={request.id}
                  className="rounded-xl border border-slate-700 p-4"
                >
                  <div className="flex flex-wrap justify-between gap-2">
                    <h3 className="font-semibold">
                      {request.firm_name || request.firm_id}
                    </h3>

                    <span className="text-sm capitalize">
                      {request.status}
                    </span>
                  </div>

                  <p className="mt-2 text-sm">
                    {labels[request.current_plan] ||
                      request.current_plan}
                    {" → "}
                    {labels[request.requested_plan] ||
                      request.requested_plan}
                  </p>

                  <p className="mt-1 text-sm text-slate-300">
                    Market: {request.legal_market || "Not specified"}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    Firm ID: {request.firm_id}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    {new Date(request.created_at).toLocaleString()}
                  </p>

                  {reservation && (
                    <div className="mt-3 rounded-lg border border-teal-500/30 p-3 text-sm">
                      <p className="font-semibold text-teal-300">
                        {reservationLabels[reservation.status] ||
                          reservation.status}
                      </p>

                      <p className="mt-1">
                        {(reservation.monthly_amount_cents / 100)
                          .toLocaleString("en-US", {
                            style: "currency",
                            currency: "USD",
                          })}/month
                      </p>

                      {["approved", "approval_expired"].includes(
                        reservation.status
                      ) && (
                        <p className="mt-1">
                          Approval expires:{" "}
                          {new Date(
                            reservation.expires_at
                          ).toLocaleString()}
                        </p>
                      )}

                      <p className="mt-1">
                        Membership terms:{" "}
                        {reservation.terms_accepted
                          ? "Accepted"
                          : "Not yet accepted"}
                      </p>
                    </div>
                  )}

                  {request.status === "pending" && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {!approvalExists && (
                        <button
                          type="button"
                          disabled={working || loading}
                          onClick={() =>
                            void resolve(request, "completed")
                          }
                          className="rounded-lg bg-teal-700 px-4 py-2 text-sm text-white"
                        >
                          {premium
                            ? "Approve Availability"
                            : request.requested_plan === "free"
                              ? "Approve & Apply Downgrade"
                              : "Approve & Apply Paid Membership"}
                        </button>
                      )}

                      {!checkoutProtected && (
                        <button
                          type="button"
                          disabled={working || loading}
                          onClick={() =>
                            void resolve(request, "declined")
                          }
                          className="rounded-lg border border-red-400/50 px-4 py-2 text-sm text-red-300"
                        >
                          {approvalExists
                            ? "Revoke Approval"
                            : "Decline"}
                        </button>
                      )}

                      {checkoutProtected && (
                        <p className="text-sm text-slate-300">
                          Existing checkout or subscription
                          requires billing reconciliation.
                        </p>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}