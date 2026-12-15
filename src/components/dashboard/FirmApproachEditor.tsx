import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import {
  HeartHandshake,
  MessageCircle,
  Users,
  Scale,
  ClipboardList,
  Heart,
  RefreshCw,
  ArrowRight,
} from "lucide-react";

import { supabase, isSupabaseConfigured } from "@/lib/supabase";

const sections = [
  {
    key: "philosophy",
    title: "Our Philosophy",
    description: "Describe the values, principles and beliefs that guide your practice.",
    icon: HeartHandshake,
  },
  {
    key: "communication",
    title: "Communication & Accessibility",
    description: "Explain how your firm communicates with clients and keeps them informed.",
    icon: MessageCircle,
  },
  {
    key: "client_experience",
    title: "The Client Experience",
    description: "Describe what clients can expect when working with your legal team.",
    icon: Users,
  },
  {
    key: "legal_approach",
    title: "Our Legal Approach",
    description: "Explain how your firm evaluates legal challenges and develops strategies.",
    icon: Scale,
  },
  {
    key: "first_consultation",
    title: "Your First Consultation",
    description: "Help prospective clients understand what to expect and how to prepare.",
    icon: ClipboardList,
  },
  {
    key: "community_commitment",
    title: "Our Commitment to El Paso",
    description: "Share your connection to El Paso and your involvement in the community.",
    icon: Heart,
  },
] as const;

type FieldKey = typeof sections[number]["key"];

type Draft = Record<FieldKey, string>;

type Revision = Record<FieldKey, string | null> & {
  id: string;
  status: string;
  admin_response: string | null;
  created_at: string;
  moderated_at: string | null;
};

const selectFields =
  "id,philosophy,communication,client_experience,legal_approach,first_consultation,community_commitment,status,admin_response,created_at,moderated_at";

const emptyDraft: Draft = {
  philosophy: "",
  communication: "",
  client_experience: "",
  legal_approach: "",
  first_consultation: "",
  community_commitment: "",
};

const statusLabels: Record<string, string> = {
  pending: "Pending Editorial Review",
  approved: "Approved",
  declined: "Revision Requested / Declined",
  superseded: "Replaced",
  removed: "Removed",
};

function makeDraft(revision: Revision | null): Draft {
  const draft = { ...emptyDraft };

  sections.forEach(({ key }) => {
    draft[key] = revision?.[key] ?? "";
  });

  return draft;
}

export function FirmApproachEditor({
  firmId,
  userId,
}: {
  firmId: string;
  userId: string;
}) {
  const [draft, setDraft] = useState<Draft>({ ...emptyDraft });
  const [pending, setPending] = useState<Revision | null>(null);
  const [approved, setApproved] = useState<Revision | null>(null);
  const [latest, setLatest] = useState<Revision | null>(null);
  const [eligible, setEligible] = useState(false);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [refresh, setRefresh] = useState(0);

  const savingRef = useRef(false);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setReady(false);
    setEligible(false);
    setError("");
    setPending(null);
    setApproved(null);
    setLatest(null);
    setDraft({ ...emptyDraft });
    setConsent(false);

    async function load() {
      try {
        if (!supabase || !isSupabaseConfigured) {
          throw new Error("Their Approach is currently unavailable.");
        }

        const { data: firm, error: firmError } = await supabase
          .from("firms")
          .select("id,approved,is_active,status")
          .eq("id", firmId)
          .eq("user_id", userId)
          .maybeSingle();

        if (firmError || !firm) {
          throw new Error("Unable to verify firm ownership.");
        }

        if (!active) return;

        setEligible(
          firm.approved === true &&
          firm.is_active === true &&
          firm.status === "active"
        );

        const [pendingResult, approvedResult, latestResult] =
          await Promise.all([
            supabase
              .from("firm_approach_submissions")
              .select(selectFields)
              .eq("firm_id", firmId)
              .eq("status", "pending")
              .maybeSingle(),

            supabase
              .from("firm_approach_submissions")
              .select(selectFields)
              .eq("firm_id", firmId)
              .eq("status", "approved")
              .maybeSingle(),

            supabase
              .from("firm_approach_submissions")
              .select(selectFields)
              .eq("firm_id", firmId)
              .order("created_at", { ascending: false })
              .order("id", { ascending: false })
              .limit(1)
              .maybeSingle(),
          ]);

        if (!active) return;

        if (
          pendingResult.error ||
          approvedResult.error ||
          latestResult.error
        ) {
          throw new Error(
            "Their Approach could not be loaded. Please try again later."
          );
        }

        const pendingRevision = pendingResult.data as Revision | null;
        const approvedRevision = approvedResult.data as Revision | null;
        const latestRevision = latestResult.data as Revision | null;

        setPending(pendingRevision);
        setApproved(approvedRevision);
        setLatest(latestRevision);

        setDraft(
          makeDraft(
            pendingRevision ??
            latestRevision ??
            approvedRevision
          )
        );

        setReady(true);
      } catch (failure) {
        if (active) {
          setError(
            failure instanceof Error
              ? failure.message
              : "Unable to load Their Approach."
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
  }, [firmId, userId, refresh]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      !supabase ||
      !ready ||
      !eligible ||
      pending ||
      savingRef.current
    ) return;

    setError("");
    setMessage("");

    const normalized = Object.fromEntries(
      sections.map(({ key }) => [
        key,
        draft[key].trim() || null,
      ])
    ) as Record<FieldKey, string | null>;

    const values = Object.values(normalized);

    if (!values.some(Boolean)) {
      setError("Complete at least one storytelling section.");
      return;
    }

    if (
      values.some(
        (value) =>
          value !== null &&
          (value.length < 10 || value.length > 2000)
      )
    ) {
      setError(
        "Each completed section must contain between 10 and 2,000 characters."
      );
      return;
    }

    if (!consent) {
      setError("Please acknowledge the editorial requirements.");
      return;
    }

    savingRef.current = true;
    setSaving(true);

    try {
      const { data, error: insertError } = await supabase
        .from("firm_approach_submissions")
        .insert({
          firm_id: firmId,
          ...normalized,
          consent_version: "epbl-approach-v1",
        })
        .select(selectFields)
        .single();

      if (insertError || !data) {
        if (insertError?.code === "23505") {
          setReady(false);
          throw new Error(
            "A revision is already pending. Refresh to see its status."
          );
        }

        setReady(false);

        throw new Error(
          "Submission could not be confirmed. Refresh before submitting again."
        );
      }

      const revision = data as Revision;

      setPending(revision);
      setLatest(revision);
      setDraft(makeDraft(revision));
      setConsent(false);

      setMessage(
        "Your Their Approach content has been submitted for editorial review."
      );
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Unable to confirm submission."
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  const disabled =
    loading || !ready || !eligible || !!pending || saving;

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white">
      <div className="bg-gradient-to-br from-[#071D2F] via-[#0F2A43] to-[#176B78] p-7 text-white sm:p-9">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F3D68C]">
          Your Firm. Your Story.
        </p>

        <h3 className="mt-3 font-serif text-3xl font-semibold">
          Their Approach
        </h3>

        <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-200">
          Help El Pasoans understand the people, philosophy,
          values and professional approach behind your firm.
        </p>
      </div>

      <div className="space-y-6 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="font-semibold text-[#0F2A43]">
              Editorial Status
            </p>
            <p className="text-sm text-slate-600">
              {loading
                ? "Loading..."
                : !ready
                  ? "Status unavailable"
                  : pending
                    ? "Pending Editorial Review"
                    : latest
                      ? statusLabels[latest.status] ?? latest.status
                      : "No submissions yet"}
            </p>
          </div>

          <button
            type="button"
            disabled={loading || saving}
            onClick={() => {
              if (
                ready &&
                !pending &&
                !window.confirm(
                  "Refresh submission status? Unsaved edits will be discarded."
                )
              ) return;

              setMessage("");
              setRefresh((value) => value + 1);
            }}
            className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold text-teal-800 disabled:opacity-50"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh Status
          </button>
        </div>

        {ready && approved && (
          <p className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm leading-6 text-teal-900">
            Your firm has an approved revision. That version remains
            in place while new revisions are reviewed, subject to
            your firm's public listing eligibility.
          </p>
        )}

        {ready && !eligible && (
          <p className="rounded-xl bg-amber-50 p-4 text-sm leading-6 text-amber-900">
            An approved, active firm profile is required to submit
            Their Approach content. No paid membership upgrade is required.
          </p>
        )}

        {pending && (
          <p className="rounded-xl bg-amber-50 p-4 text-sm leading-6 text-amber-900">
            Your current submission is under editorial review.
            You may submit another revision after a decision is made.
          </p>
        )}

        {latest?.admin_response && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
            <p className="font-semibold text-[#0F2A43]">
              Editorial Feedback
            </p>
            <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
              {latest.admin_response}
            </p>
          </div>
        )}

        <form onSubmit={submit}>
          <fieldset
            disabled={disabled}
            className="space-y-5 disabled:opacity-70"
          >
            <div className="grid gap-5 lg:grid-cols-2">
              {sections.map(({ key, title, description, icon: Icon }) => (
                <div
                  key={key}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-5"
                >
                  <label htmlFor={`approach-${key}`}>
                    <span className="flex items-center gap-3">
                      <Icon className="h-6 w-6 shrink-0 text-teal-700" />
                      <span className="font-serif text-xl font-semibold text-[#0F2A43]">
                        {title}
                      </span>
                    </span>

                    <span className="mt-3 block text-sm leading-6 text-slate-600">
                      {description}
                    </span>
                  </label>

                  <textarea
                    id={`approach-${key}`}
                    value={draft[key]}
                    maxLength={2000}
                    rows={6}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        [key]: event.target.value,
                      }))
                    }
                    className="mt-4 w-full rounded-xl border border-slate-300 bg-white p-4 text-sm leading-6 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-100"
                    placeholder="Tell us in your own words..."
                  />

                  <p className="mt-2 text-right text-xs text-slate-500">
                    {draft[key].length.toLocaleString()} / 2,000
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-slate-50 p-5 text-xs leading-6 text-slate-600">
              All six sections are optional, but at least one must
              contain meaningful content. Use accurate statements
              about your firm. Avoid guarantees of legal outcomes,
              misleading claims, confidential client information
              and unsupported comparisons.
              <br /><br />
              Each submission is a complete proposed replacement
              of your Their Approach content. Blank sections will
              be omitted if the revision is approved.
            </div>

            <label className="flex items-start gap-3 text-sm leading-6 text-slate-700">
              <input
                type="checkbox"
                required
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
                className="mt-1 h-4 w-4 shrink-0 accent-teal-700"
              />

              <span>
                I am authorized to provide this content on behalf of
                my firm. I confirm that the information is accurate
                and authorize EPBL to publish approved content on
                our public firm profile. I understand that submission
                is subject to editorial review.
              </span>
            </label>

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F2A43] px-6 py-4 text-sm font-semibold text-white hover:bg-[#176B78] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Submitting..." : "Submit Their Approach for Review"}
              {!saving && <ArrowRight className="h-4 w-4" />}
            </button>
          </fieldset>
        </form>

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">
            {error}
          </p>
        )}

        {message && (
          <p role="status" className="rounded-xl bg-teal-50 p-4 text-sm text-teal-900">
            {message}
          </p>
        )}

        <p className="text-xs leading-6 text-slate-500">
          Their Approach is saved separately from your main firm
          profile. Editorial participation does not guarantee
          endorsement, professional ranking or preferential coverage.
        </p>
      </div>
    </section>
  );
}