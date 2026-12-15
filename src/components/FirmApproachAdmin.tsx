import { useEffect, useRef, useState } from "react";
import {
  HeartHandshake,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";

import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";

const fields = [
  ["philosophy", "Our Philosophy"],
  ["communication", "Communication & Accessibility"],
  ["client_experience", "The Client Experience"],
  ["legal_approach", "Our Legal Approach"],
  ["first_consultation", "Your First Consultation"],
  ["community_commitment", "Our Commitment to El Paso"],
] as const;

type FieldKey = typeof fields[number][0];

type Status =
  | "pending"
  | "approved"
  | "declined"
  | "superseded"
  | "removed";

type Decision = "approved" | "declined" | "removed";

type Revision = Record<FieldKey, string | null> & {
  id: string;
  firm_id: string;
  status: Status;
  consent_version: string;
  admin_response: string | null;
  created_at: string;
  updated_at: string;
  moderated_at: string | null;
};

const selectFields =
  "id,firm_id,philosophy,communication,client_experience,legal_approach,first_consultation,community_commitment,status,consent_version,admin_response,created_at,updated_at,moderated_at";

const statusLabels: Record<Status, string> = {
  pending: "Pending Review",
  approved: "Published",
  declined: "Declined / Revision Requested",
  superseded: "Replaced",
  removed: "Removed",
};

const fieldClass =
  "mt-2 w-full rounded-lg border border-slate-600 bg-slate-950 p-3 text-sm text-white";

const buttonClass =
  "rounded-lg border border-slate-600 px-4 py-2 text-sm font-semibold hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50";

const pageSize = 25;

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-US", {
    timeZone: "America/Denver",
    dateStyle: "medium",
    timeStyle: "short",
  }) + " MT";
}

function ReviewControls({
  revision,
  busy,
  onDecision,
}: {
  revision: Revision;
  busy: boolean;
  onDecision: (
    revision: Revision,
    decision: Decision,
    response: string
  ) => Promise<void>;
}) {
  const [response, setResponse] = useState("");

  if (
    revision.status !== "pending" &&
    revision.status !== "approved"
  ) return null;

  return (
    <div className="mt-6 space-y-4 border-t border-slate-700 pt-6">
      <label className="block text-sm font-semibold">
        Editorial Response to Firm
        <textarea
          className={fieldClass}
          rows={4}
          maxLength={4000}
          value={response}
          disabled={busy}
          onChange={(event) => setResponse(event.target.value)}
          placeholder="Provide feedback or explain your editorial decision."
        />
      </label>

      <p className="text-xs leading-6 text-slate-400">
        This response is visible to the firm.
        Do not include confidential internal notes.
      </p>

      <div className="flex flex-wrap gap-3">
        {revision.status === "pending" && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => void onDecision(
                revision,
                "approved",
                response
              )}
              className="rounded-lg bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-600 disabled:opacity-50"
            >
              Approve &amp; Publish
            </button>

            <button
              type="button"
              disabled={busy || !response.trim()}
              onClick={() => void onDecision(
                revision,
                "declined",
                response
              )}
              className={buttonClass}
            >
              Request Revision / Decline
            </button>
          </>
        )}

        {revision.status === "approved" && (
          <button
            type="button"
            disabled={busy || !response.trim()}
            onClick={() => void onDecision(
              revision,
              "removed",
              response
            )}
            className="rounded-lg border border-red-600 px-5 py-3 text-sm font-semibold text-red-300 disabled:opacity-50"
          >
            Remove Published Content
          </button>
        )}
      </div>

      {busy && (
        <p role="status" className="text-sm text-teal-300">
          Saving editorial decision...
        </p>
      )}
    </div>
  );
}

function ApproachQueue({ userId }: { userId: string }) {
  const [items, setItems] = useState<Revision[]>([]);
  const [firmNames, setFirmNames] =
    useState<Record<string, string>>({});

  const [filter, setFilter] =
    useState<Status | "all">("pending");

  const [page, setPage] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const savingRef = useRef(false);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError("");
    setItems([]);
    setFirmNames({});
    setSelected(null);
    setHasNext(false);

    async function load() {
      try {
        if (!supabase) {
          throw new Error("Database connection unavailable.");
        }

        const { data: administrator, error: roleError } =
          await supabase
            .from("admin_users")
            .select("role")
            .eq("user_id", userId)
            .maybeSingle();

        if (
          roleError ||
          administrator?.role !== "super_admin"
        ) {
          throw new Error("Super administrator access is required.");
        }

        let query = supabase
          .from("firm_approach_submissions")
          .select(selectFields);

        if (filter !== "all") {
          query = query.eq("status", filter);
        }

        const { data, error: queryError } =
          await query
            .order("created_at", { ascending: false })
            .order("id", { ascending: false })
            .range(
              page * pageSize,
              page * pageSize + pageSize
            );

        if (queryError) {
          throw new Error(
            "The Their Approach review queue is currently unavailable."
          );
        }

        if (!active) return;

        const rows = (data ?? []) as Revision[];
        const currentPage = rows.slice(0, pageSize);

        setItems(currentPage);
        setHasNext(rows.length > pageSize);

        const firmIds = [
          ...new Set(
            currentPage.map((item) => item.firm_id)
          ),
        ];

        if (firmIds.length > 0) {
          const { data: firms } = await supabase
            .from("firms")
            .select("id,name")
            .in("id", firmIds);

          if (active && firms) {
            setFirmNames(
              Object.fromEntries(
                firms.map((firm) => [
                  String(firm.id),
                  String(firm.name),
                ])
              )
            );
          }
        }
      } catch (failure) {
        if (active) {
          setError(
            failure instanceof Error
              ? failure.message
              : "Unable to load review queue."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [userId, filter, page, refresh]);

  async function makeDecision(
    revision: Revision,
    decision: Decision,
    response: string
  ) {
    if (!supabase || savingRef.current || loading) return;

    const trimmedResponse = response.trim();

    if (
      decision !== "approved" &&
      !trimmedResponse
    ) {
      setError("Please provide an explanation to the firm.");
      return;
    }

    const confirmation =
      decision === "approved"
        ? "Approve and publish this complete revision? It will replace any previous approved version."
        : decision === "declined"
          ? "Decline this revision? Previously approved content will remain published."
          : "Remove this approved content from the public firm profile?";

    if (!window.confirm(confirmation)) return;

    savingRef.current = true;
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const { data: auth, error: authError } =
        await supabase.auth.getUser();

      if (
        authError ||
        !auth.user ||
        auth.user.id !== userId
      ) {
        throw new Error(
          "Administrator session changed. Sign in again."
        );
      }

      const { data, error: decisionError } =
        await supabase.rpc(
          "epbl_review_firm_approach",
          {
            p_submission_id: revision.id,
            p_expected_updated_at: revision.updated_at,
            p_decision: decision,
            p_response: trimmedResponse || null,
          }
        );

      if (decisionError || data !== revision.id) {
        throw new Error(
          "Decision could not be confirmed. Refresh the queue before trying again."
        );
      }

      setMessage(
        decision === "approved"
          ? "Revision approved for publication."
          : decision === "declined"
            ? "Revision declined. Editorial feedback saved."
            : "Published content removed."
      );

      setSelected(null);
      setPage(0);
      setRefresh((value) => value + 1);
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Unable to confirm editorial decision."
      );
    } finally {
      savingRef.current = false;
      setBusy(false);
    }
  }

  return (
    <section
      aria-labelledby="approach-admin-title"
      className="mb-12 border-b border-slate-800 pb-12"
    >
      <div className="mb-6 rounded-2xl border border-slate-700 bg-gradient-to-br from-slate-900 to-[#0F2A43] p-7">
        <HeartHandshake className="mb-4 h-9 w-9 text-amber-300" />

        <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">
          Firm Storytelling &amp; Editorial Review
        </p>

        <h2
          id="approach-admin-title"
          className="mt-3 font-serif text-3xl font-semibold"
        >
          Their Approach Management
        </h2>

        <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-300">
          Review authentic firm-authored content before
          it appears on public law firm profiles.
        </p>
      </div>

      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <label className="block text-sm font-semibold">
          Revision Status
          <select
            className={fieldClass}
            value={filter}
            disabled={busy || loading}
            onChange={(event) => {
              setFilter(
                event.target.value as Status | "all"
              );
              setPage(0);
              setMessage("");
            }}
          >
            <option value="all">All Revisions</option>

            {Object.entries(statusLabels).map(
              ([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              )
            )}
          </select>
        </label>

        <button
          type="button"
          disabled={busy || loading}
          onClick={() => {
            setMessage("");
            setRefresh((value) => value + 1);
          }}
          className={`${buttonClass} inline-flex items-center gap-2`}
        >
          <RefreshCw className="h-4 w-4" />
          Refresh Queue
        </button>
      </div>

      {error && (
        <p role="alert" className="mb-5 rounded-xl border border-red-700 p-4 text-sm text-red-200">
          {error}
        </p>
      )}

      {message && (
        <p role="status" className="mb-5 rounded-xl border border-teal-700 p-4 text-sm text-teal-200">
          {message}
        </p>
      )}

      {loading && (
        <p role="status">Loading firm storytelling submissions...</p>
      )}

      {!loading && !error && items.length === 0 && (
        <p className="rounded-xl border border-slate-700 p-6 text-sm text-slate-300">
          No matching revisions on this page.
        </p>
      )}

      {!loading && (
        <div className="space-y-5">
          {items.map((revision) => (
            <article
              key={revision.id}
              className="rounded-xl border border-slate-700 bg-slate-900 p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="break-words text-lg font-semibold text-amber-300">
                    {firmNames[revision.firm_id] ?? revision.firm_id}
                  </h3>

                  <p className="mt-2 text-xs text-slate-400">
                    Submitted: {formatDate(revision.created_at)}
                  </p>
                </div>

                <span className="rounded-full border border-slate-600 px-3 py-1 text-xs">
                  {statusLabels[revision.status]}
                </span>
              </div>

              <button
                type="button"
                disabled={busy}
                aria-expanded={selected === revision.id}
                onClick={() => setSelected(
                  selected === revision.id
                    ? null
                    : revision.id
                )}
                className={`${buttonClass} mt-4`}
              >
                {selected === revision.id
                  ? "Close Review"
                  : "Review Firm Content"}
              </button>

              {selected === revision.id && (
                <div className="mt-6 space-y-5">
                  <div className="flex items-center gap-2 text-sm text-teal-300">
                    <ShieldCheck className="h-5 w-5" />
                    Recorded consent version: {revision.consent_version}
                  </div>

                  <div className="grid gap-4 lg:grid-cols-2">
                    {fields.map(([key, title]) => (
                      <div
                        key={key}
                        className="rounded-xl border border-slate-700 bg-slate-950 p-5"
                      >
                        <h4 className="font-semibold text-amber-200">
                          {title}
                        </h4>

                        <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-slate-300">
                          {revision[key] || "Not provided"}
                        </p>
                      </div>
                    ))}
                  </div>

                  {revision.admin_response && (
                    <div className="rounded-xl border border-slate-700 p-5">
                      <h4 className="font-semibold">
                        Previous Editorial Response
                      </h4>

                      <p className="mt-3 whitespace-pre-wrap break-words text-sm text-slate-300">
                        {revision.admin_response}
                      </p>
                    </div>
                  )}

                  {revision.moderated_at && (
                    <p className="text-xs text-slate-400">
                      Last moderated: {formatDate(revision.moderated_at)}
                    </p>
                  )}

                  <ReviewControls
                    key={revision.id + ":" + revision.updated_at}
                    revision={revision}
                    busy={busy}
                    onDecision={makeDecision}
                  />
                </div>
              )}
            </article>
          ))}

          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              disabled={page === 0 || busy}
              onClick={() => setPage((value) => value - 1)}
              className={buttonClass}
            >
              Previous
            </button>

            <span className="text-sm text-slate-400">
              Page {page + 1}
            </span>

            <button
              type="button"
              disabled={!hasNext || busy}
              onClick={() => setPage((value) => value + 1)}
              className={buttonClass}
            >
              Next
            </button>
          </div>
        </div>
      )}

      <p className="mt-6 text-xs leading-6 text-slate-400">
        Review submissions for accuracy, misleading claims,
        unsupported comparisons, outcome guarantees and
        confidential client information. Approval replaces the
        complete previously approved revision. Blank sections
        will not appear publicly. Publication remains subject
        to the firm's active listing eligibility.
      </p>
    </section>
  );
}

export default function FirmApproachAdmin() {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <ApproachQueue
      key={user.id}
      userId={user.id}
    />
  );
}