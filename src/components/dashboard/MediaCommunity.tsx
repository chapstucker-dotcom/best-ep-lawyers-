import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import {
  Mic,
  Video,
  FileText,
  MessageCircle,
  CalendarDays,
  HeartHandshake,
  Users,
  ClipboardList,
  ArrowRight,
  RefreshCw,
} from "lucide-react";

import { supabase, isSupabaseConfigured } from "@/lib/supabase";

type RequestType =
  | "feature"
  | "interview"
  | "article"
  | "ask_attorney"
  | "event"
  | "community_spotlight"
  | "speaking";

interface MediaSubmission {
  id: string;
  request_type: RequestType;
  title: string;
  status: string;
  created_at: string;
  admin_response: string | null;
  confirmed_at: string | null;
  meeting_details: string | null;
}

interface MediaCommunityProps {
  firmId: string;
}

const opportunities = [
  {
    id: "feature",
    icon: Mic,
    title: "Request a Feature",
    description: "Introduce the people, personality, expertise and values behind your law firm.",
  },
  {
    id: "interview",
    icon: Video,
    title: "Schedule an Interview",
    description: "Discuss your firm or important legal topics through an in-person or Zoom interview.",
  },
  {
    id: "article",
    icon: FileText,
    title: "Submit an Article",
    description: "Contribute educational articles that help El Pasoans understand their legal options.",
  },
  {
    id: "ask_attorney",
    icon: MessageCircle,
    title: "Ask an Attorney",
    description: "Address common legal questions through informative educational discussions.",
  },
  {
    id: "event",
    icon: CalendarDays,
    title: "Promote an Event",
    description: "Share upcoming seminars, educational programs and community events.",
  },
  {
    id: "community_spotlight",
    icon: HeartHandshake,
    title: "Community Spotlight",
    description: "Highlight charitable initiatives, nonprofit involvement and community service.",
  },
  {
    id: "speaking",
    icon: Users,
    title: "Speaking Opportunities",
    description: "Participate in community discussions and educational programs.",
  },
] as const;

const statusLabels: Record<string, string> = {
  pending: "Pending Review",
  in_review: "In Review",
  approved: "Approved",
  scheduled: "Interview Scheduled",
  declined: "Declined",
  closed: "Closed",
};

const fieldClass =
  "mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-100";

const labelClass = "block text-sm font-semibold text-[#0F2A43]";

const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F2A43] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#176B78] disabled:cursor-not-allowed disabled:opacity-50";

function formatMountainDate(value: string) {
  return new Date(value).toLocaleString("en-US", {
    timeZone: "America/Denver",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function MediaCommunity({ firmId }: MediaCommunityProps) {
  const [requestType, setRequestType] =
    useState<RequestType>("feature");

  const [interviewFormat, setInterviewFormat] =
    useState("zoom");

  const [submissions, setSubmissions] =
    useState<MediaSubmission[]>([]);

  const [loading, setLoading] = useState(true);
  const [backendReady, setBackendReady] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const submittingRef = useRef(false);
  const formSection = useRef<HTMLElement>(null);

  const selectedOpportunity =
    opportunities.find((item) => item.id === requestType)
    ?? opportunities[0];

  useEffect(() => {
    let active = true;

    setLoading(true);
    setBackendReady(false);
    setLoadError("");
    setSubmissions([]);

    async function loadSubmissions() {
      if (!supabase || !isSupabaseConfigured) {
        if (active) {
          setLoadError("Media submissions are currently unavailable.");
          setLoading(false);
        }
        return;
      }

      try {
        const { data, error } = await supabase
          .from("firm_media_submissions")
          .select(
            "id,request_type,title,status,created_at,admin_response,confirmed_at,meeting_details"
          )
          .eq("firm_id", firmId)
          .order("created_at", { ascending: false })
          .limit(50);

        if (!active) return;

        if (error) throw error;

        setSubmissions((data ?? []) as MediaSubmission[]);
        setBackendReady(true);
      } catch {
        if (active) {
          setLoadError(
            "Media submissions are currently unavailable. Please try again later."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadSubmissions();

    return () => {
      active = false;
    };
  }, [firmId, refreshKey]);

  function chooseOpportunity(type: RequestType) {
    setRequestType(type);
    setSubmitError("");
    setSuccessMessage("");
    formSection.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      submittingRef.current ||
      !backendReady ||
      !supabase
    ) {
      return;
    }

    const form = event.currentTarget;
    const values = new FormData(form);

    const read = (key: string) =>
      String(values.get(key) ?? "").trim();

    const title = read("title");
    const details = read("details");

    setSubmitError("");
    setSuccessMessage("");

    if (title.length < 3 || details.length < 10) {
      setSubmitError(
        "Please provide a title and sufficient information about your request."
      );
      return;
    }

    if (
      requestType === "interview" &&
      (
        !read("participants") ||
        !read("interview_topic") ||
        !read("preferred_date") ||
        !read("preferred_time") ||
        (interviewFormat === "in_person" && !read("location"))
      )
    ) {
      setSubmitError("Please complete all required interview fields.");
      return;
    }

    if (
      requestType === "event" &&
      (!read("event_date") || !read("location"))
    ) {
      setSubmitError("Please provide the event date and location.");
      return;
    }

    if (values.get("editorial_consent") !== "on") {
      setSubmitError("Please acknowledge the editorial submission requirements.");
      return;
    }

    const payload = {
      firm_id: firmId,
      request_type: requestType,
      title,
      details,
      participants:
        requestType === "interview"
          ? read("participants") : null,
      interview_format:
        requestType === "interview"
          ? interviewFormat : null,
      interview_topic:
        requestType === "interview"
          ? read("interview_topic") : null,
      preferred_date:
        requestType === "interview"
          ? read("preferred_date") : null,
      preferred_time:
        requestType === "interview"
          ? read("preferred_time") : null,
      event_date:
        requestType === "event"
          ? read("event_date") : null,
      location:
        requestType === "event" ||
        (requestType === "interview" && interviewFormat === "in_person")
          ? read("location") : null,
    };

    submittingRef.current = true;
    setSaving(true);

    try {
      const { error } = await supabase
        .from("firm_media_submissions")
        .insert(payload);

      if (error) throw error;

      form.reset();
      setInterviewFormat("zoom");

      setSuccessMessage(
        "Your request has been received and is pending editorial review. You can track its status under My Submissions."
      );

      setRefreshKey((value) => value + 1);
    } catch {
      setSubmitError(
        "We could not confirm your submission. Check My Submissions before attempting to submit again."
      );
    } finally {
      submittingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#071D2F] via-[#0F2A43] to-[#176B78] p-8 text-white sm:p-12">
        <p className="mb-4 text-xs font-semibold uppercase tracking-[0.25em] text-[#F3D68C]">
          EPBL Professional Participation
        </p>

        <h2 className="font-serif text-4xl font-semibold leading-tight sm:text-5xl">
          Media &amp; Community Opportunities
        </h2>

        <p className="mt-5 max-w-3xl text-lg leading-8 text-slate-200">
          Share your expertise. Tell your story.
          Strengthen our community.
        </p>
      </section>

      {loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900"
        >
          <span>{loadError}</span>
          <button
            type="button"
            disabled={loading || saving}
            onClick={() => setRefreshKey((value) => value + 1)}
            className="inline-flex items-center gap-2 font-semibold underline"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
        </div>
      )}

      <section className="grid items-center gap-8 rounded-3xl border border-[#D4A62A]/40 bg-[#0F2A43] p-8 text-white shadow-lg sm:p-10 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <Mic className="mb-5 h-10 w-10 text-[#F3D68C]" aria-hidden="true" />

          <h3 className="font-serif text-3xl font-semibold sm:text-4xl">
            Request a Feature
          </h3>

          <p className="mt-4 max-w-2xl leading-7 text-slate-200">
            Introduce the people, personality, expertise and values
            behind your law firm through EPBL's editorial and
            multimedia platform.
          </p>
        </div>

        <div className="rounded-2xl border border-white/20 bg-white/5 p-6">
          <p className="font-semibold text-[#F3D68C]">
            Tell Your Firm's Story
          </p>

          <p className="mt-3 text-sm leading-6 text-slate-200">
            Propose a feature for editorial consideration.
            Participation is subject to review and approval.
          </p>

          <button
            type="button"
            disabled={!backendReady || saving}
            onClick={() => chooseOpportunity("feature")}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#D4A62A] px-5 py-4 font-bold text-[#071D2F] transition hover:bg-[#F3D68C] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Request a Feature
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      <section>
        <h3 className="mb-3 font-serif text-3xl font-semibold text-[#0F2A43]">
          Ways to Participate
        </h3>

        <p className="mb-7 text-slate-600">
          Explore opportunities to contribute to El Paso's legal
          education and community conversation.
        </p>

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {opportunities.slice(1).map(({ id, icon: Icon, title, description }) => (
            <article
              key={id}
              className="flex min-h-[280px] flex-col rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"
            >
              <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
                <Icon className="h-8 w-8" aria-hidden="true" />
              </div>

              <h4 className="font-serif text-2xl font-semibold text-[#0F2A43]">
                {title}
              </h4>

              <p className="mt-3 flex-1 text-sm leading-7 text-slate-600">
                {description}
              </p>

              <button
                type="button"
                disabled={!backendReady || saving}
                onClick={() => chooseOpportunity(id)}
                className="mt-5 inline-flex items-center gap-2 self-start text-sm font-semibold text-teal-800 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </button>
            </article>
          ))}
        </div>
      </section>

      <section
        ref={formSection}
        className="scroll-mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10"
      >
        <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-teal-700">
          Professional Submission
        </p>

        <h3 className="font-serif text-3xl font-semibold text-[#0F2A43]">
          {selectedOpportunity.title}
        </h3>

        <p className="mt-3 text-sm leading-6 text-slate-600">
          {selectedOpportunity.description}
        </p>

        <form onSubmit={handleSubmit} className="mt-8">
          <fieldset
            disabled={!backendReady || saving}
            className="space-y-6 disabled:opacity-60"
          >
            <label className={labelClass}>
              Participation Type
              <select
                className={fieldClass}
                value={requestType}
                onChange={(event) => {
                  setRequestType(event.target.value as RequestType);
                  setSubmitError("");
                  setSuccessMessage("");
                }}
              >
                {opportunities.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
              </select>
            </label>

            <label className={labelClass}>
              Title or Proposed Topic
              <input
                name="title"
                required
                minLength={3}
                maxLength={180}
                className={fieldClass}
                placeholder="Enter a title or proposed topic"
              />
            </label>

            {requestType === "interview" && (
              <div className="grid gap-6 rounded-2xl bg-slate-50 p-5 sm:grid-cols-2">
                <label className={labelClass}>
                  Interview Format
                  <select
                    name="interview_format"
                    value={interviewFormat}
                    onChange={(event) =>
                      setInterviewFormat(event.target.value)
                    }
                    className={fieldClass}
                    required
                  >
                    <option value="zoom">Zoom</option>
                    <option value="in_person">In Person</option>
                  </select>
                </label>

                <label className={labelClass}>
                  Interview Topic
                  <select
                    name="interview_topic"
                    className={fieldClass}
                    required
                  >
                    <option value="">Select a topic</option>
                    <option value="meet_firm">Meet the Firm</option>
                    <option value="meet_attorney">Meet the Attorney</option>
                    <option value="legal_education">Legal Education</option>
                    <option value="current_legal_issues">Current Legal Issues</option>
                    <option value="community">Community</option>
                    <option value="other">Other</option>
                  </select>
                </label>

                <label className={`${labelClass} sm:col-span-2`}>
                  Proposed Participants
                  <input
                    name="participants"
                    required
                    maxLength={1000}
                    className={fieldClass}
                    placeholder="Names and professional titles"
                  />
                </label>

                <label className={labelClass}>
                  Preferred Date
                  <input
                    type="date"
                    name="preferred_date"
                    className={fieldClass}
                    required
                  />
                </label>

                <label className={labelClass}>
                  Preferred Time (Mountain Time)
                  <input
                    type="time"
                    name="preferred_time"
                    className={fieldClass}
                    required
                  />
                </label>

                {interviewFormat === "in_person" && (
                  <label className={`${labelClass} sm:col-span-2`}>
                    Proposed Interview Location
                    <input
                      name="location"
                      required
                      maxLength={500}
                      className={fieldClass}
                    />
                  </label>
                )}

                <p className="text-xs leading-6 text-slate-600 sm:col-span-2">
                  Preferred dates and times are requests, not confirmed
                  appointments. All scheduling is subject to editorial availability.
                </p>
              </div>
            )}

            {requestType === "event" && (
              <div className="grid gap-6 rounded-2xl bg-slate-50 p-5 sm:grid-cols-2">
                <label className={labelClass}>
                  Event Date
                  <input
                    type="date"
                    name="event_date"
                    required
                    className={fieldClass}
                  />
                </label>

                <label className={labelClass}>
                  Event Location
                  <input
                    name="location"
                    required
                    maxLength={500}
                    className={fieldClass}
                  />
                </label>
              </div>
            )}

            <label className={labelClass}>
              {requestType === "article"
                ? "Article Content or Draft"
                : "Additional Information"}
              <textarea
                name="details"
                required
                minLength={10}
                maxLength={20000}
                rows={requestType === "article" ? 12 : 6}
                className={fieldClass}
                placeholder="Tell us about your proposed contribution."
              />
            </label>

            <p className="rounded-xl bg-slate-50 p-4 text-xs leading-6 text-slate-600">
              Do not include confidential client information,
              privileged communications, sensitive case details or
              personal information belonging to third parties.
            </p>

            <label className="flex items-start gap-3 text-sm leading-6 text-slate-700">
              <input
                name="editorial_consent"
                type="checkbox"
                required
                className="mt-1 h-4 w-4 shrink-0 accent-teal-700"
              />
              <span>
                I am authorized to submit this request on behalf of
                my firm and understand that it is subject to editorial
                review. Submission does not guarantee publication
                or confirmed scheduling.
              </span>
            </label>

            <button type="submit" className={buttonClass}>
              {saving ? "Submitting Request..." : "Submit Request"}
              {!saving && <ArrowRight className="h-4 w-4" />}
            </button>
          </fieldset>

          {submitError && (
            <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-800">
              {submitError}
            </p>
          )}

          {successMessage && (
            <p role="status" className="mt-5 rounded-xl bg-teal-50 p-4 text-sm text-teal-900">
              {successMessage}
            </p>
          )}
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ClipboardList className="h-8 w-8 shrink-0 text-teal-700" aria-hidden="true" />
            <h3 className="font-serif text-2xl font-semibold text-[#0F2A43]">
              My Submissions
            </h3>
          </div>

          <button
            type="button"
            disabled={loading || saving}
            onClick={() => setRefreshKey((value) => value + 1)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-teal-800 disabled:opacity-50"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>

        {loading && (
          <p role="status" className="mt-6 text-sm text-slate-600">
            Loading your submissions...
          </p>
        )}

        {!loading && loadError && (
          <p className="mt-6 text-sm text-slate-600">
            Submission history could not be loaded.
          </p>
        )}

        {!loading && backendReady && submissions.length === 0 && (
          <p className="mt-6 rounded-xl bg-slate-50 p-5 text-sm text-slate-600">
            You have not submitted any participation requests yet.
          </p>
        )}

        {!loading && backendReady && submissions.length > 0 && (
          <div className="mt-6 space-y-4">
            <p className="text-xs text-slate-500">
              Showing up to 50 of your most recent submissions.
            </p>

            {submissions.map((submission) => (
              <article
                key={submission.id}
                className="rounded-2xl border border-slate-200 p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
                      {opportunities.find(
                        (item) => item.id === submission.request_type
                      )?.title ?? "Participation Request"}
                    </p>

                    <h4 className="mt-2 break-words font-semibold text-[#0F2A43]">
                      {submission.title}
                    </h4>
                  </div>

                  <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700">
                    {statusLabels[submission.status] ?? submission.status}
                  </span>
                </div>

                <p className="mt-3 text-xs text-slate-500">
                  Submitted: {formatMountainDate(submission.created_at)} MT
                </p>

                {submission.admin_response && (
                  <div className="mt-4 rounded-xl bg-slate-50 p-4">
                    <p className="text-xs font-semibold text-[#0F2A43]">
                      Editorial Response
                    </p>
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-700">
                      {submission.admin_response}
                    </p>
                  </div>
                )}

                {submission.status === "scheduled" && submission.confirmed_at && (
                  <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50 p-4">
                    <p className="font-semibold text-teal-900">
                      Confirmed Interview
                    </p>
                    <p className="mt-2 text-sm text-teal-900">
                      {formatMountainDate(submission.confirmed_at)} MT
                    </p>
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm text-teal-900">
                      {submission.meeting_details}
                    </p>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <p className="rounded-xl border border-slate-200 bg-white p-5 text-xs leading-6 text-slate-600">
        Editorial participation is subject to review and approval.
        Membership does not guarantee publication, favorable coverage,
        professional endorsement or ranking.
      </p>
    </div>
  );
}