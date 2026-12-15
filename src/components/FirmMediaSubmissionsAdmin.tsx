import { useEffect, useRef, useState, type FormEvent } from "react";
import { CalendarDays, ClipboardList, RefreshCw } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "@/contexts/AuthContext";

type Status =
  | "pending"
  | "in_review"
  | "approved"
  | "scheduled"
  | "declined"
  | "closed";

type Submission = {
  id: string;
  firm_id: string;
  request_type: string;
  title: string;
  details: string;
  participants: string | null;
  interview_format: string | null;
  interview_topic: string | null;
  preferred_date: string | null;
  preferred_time: string | null;
  preferred_timezone: string;
  event_date: string | null;
  location: string | null;
  status: Status;
  admin_response: string | null;
  confirmed_at: string | null;
  meeting_details: string | null;
  created_at: string;
  updated_at: string;
  moderated_at: string | null;
};

const selectFields =
  "id,firm_id,request_type,title,details,participants,interview_format,interview_topic,preferred_date,preferred_time,preferred_timezone,event_date,location,status,admin_response,confirmed_at,meeting_details,created_at,updated_at,moderated_at";

const requestLabels: Record<string, string> = {
  feature: "Feature Request",
  interview: "Interview Request",
  article: "Educational Article",
  ask_attorney: "Ask an Attorney",
  event: "Community Event",
  community_spotlight: "Community Spotlight",
  speaking: "Speaking Opportunity",
};

const statusLabels: Record<Status, string> = {
  pending: "Pending Review",
  in_review: "In Review",
  approved: "Approved",
  scheduled: "Scheduled",
  declined: "Declined",
  closed: "Closed",
};

const statuses = Object.keys(statusLabels) as Status[];

const fieldClass =
  "mt-2 w-full rounded-lg border border-slate-600 bg-slate-950 p-3 text-sm text-white";

const buttonClass =
  "rounded-lg border border-slate-600 px-4 py-2 text-sm font-semibold hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50";

const pageSize = 50;

function formatMountain(value: string) {
  return new Date(value).toLocaleString("en-US", {
    timeZone: "America/Denver",
    dateStyle: "medium",
    timeStyle: "short",
  }) + " MT";
}

function mountainInput(value: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Denver",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(value));

  const part = (type: string) =>
    parts.find((entry) => entry.type === type)?.value ?? "";

  return `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}`;
}

function ModerationForm({
  item,
  onSaved,
}: {
  item: Submission;
  onSaved: (item: Submission) => void;
}) {
  const [status, setStatus] = useState<Status>(item.status);
  const [response, setResponse] = useState(item.admin_response ?? "");
  const [meetingDetails, setMeetingDetails] = useState(item.meeting_details ?? "");
  const [meetingTime, setMeetingTime] = useState(
    item.confirmed_at ? mountainInput(item.confirmed_at) : ""
  );

  const [offset, setOffset] = useState(() => {
    if (!item.confirmed_at) return "";
    const local = mountainInput(item.confirmed_at);
    const actual = Math.floor(new Date(item.confirmed_at).getTime() / 60000);
    return Math.floor(new Date(local + "-06:00").getTime() / 60000) === actual
      ? "-06:00"
      : "-07:00";
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const savingRef = useRef(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (savingRef.current || !supabase) return;

    setError("");
    setMessage("");

    let confirmedAt: string | null = null;

    if (status === "scheduled") {
      if (
        item.request_type !== "interview" ||
        !meetingTime ||
        !offset ||
        !meetingDetails.trim()
      ) {
        setError("A confirmed interview requires a date, time, time zone and meeting arrangements.");
        return;
      }

      const date = new Date(meetingTime + offset);

      if (
        !Number.isFinite(date.getTime()) ||
        mountainInput(date.toISOString()) !== meetingTime
      ) {
        setError("The selected Mountain Time offset does not match this date and time.");
        return;
      }

      if (date.getTime() <= Date.now()) {
        setError("Please choose a future interview time.");
        return;
      }

      confirmedAt = date.toISOString();
    }

    if (!window.confirm(
      `Save "${item.title}" as ${statusLabels[status]}? The firm can see your response and confirmed arrangements.`
    )) return;

    savingRef.current = true;
    setSaving(true);

    try {
      const { data: auth, error: authError } =
        await supabase.auth.getUser();

      if (authError || !auth.user) {
        throw new Error("Your administrator session has expired.");
      }

      const { data, error: updateError } = await supabase
        .from("firm_media_submissions")
        .update({
          status,
          admin_response: response.trim() || null,
          confirmed_at: confirmedAt,
          meeting_details:
            status === "scheduled" ? meetingDetails.trim() : null,
        })
        .eq("id", item.id)
        .eq("updated_at", item.updated_at)
        .select(selectFields)
        .maybeSingle();

      if (updateError || !data) {
        throw new Error(
          "Update could not be confirmed. Refresh the queue before trying again."
        );
      }

      onSaved(data as Submission);
      setMessage("Submission updated successfully.");
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Unable to update this submission."
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="mt-6 border-t border-slate-700 pt-6">
      <fieldset disabled={saving} className="space-y-4 disabled:opacity-60">
        <label className="block text-sm font-semibold">
          Editorial Status
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as Status)}
            className={fieldClass}
          >
            {statuses
              .filter((value) => value !== "scheduled" || item.request_type === "interview")
              .map((value) => (
                <option key={value} value={value}>
                  {statusLabels[value]}
                </option>
              ))}
          </select>
        </label>

        <label className="block text-sm font-semibold">
          Response to the Firm
          <textarea
            value={response}
            onChange={(event) => setResponse(event.target.value)}
            rows={4}
            maxLength={4000}
            className={fieldClass}
            placeholder="Provide editorial feedback or next steps."
          />
        </label>

        {status === "scheduled" && (
          <div className="space-y-4 rounded-xl border border-teal-700 bg-slate-950 p-5">
            <div className="flex items-center gap-2 text-teal-300">
              <CalendarDays className="h-5 w-5" />
              <h4 className="font-semibold">Confirm Interview Arrangements</h4>
            </div>

            <label className="block text-sm">
              Confirmed Date and Time (El Paso / Mountain Time)
              <input
                type="datetime-local"
                required
                value={meetingTime}
                onChange={(event) => setMeetingTime(event.target.value)}
                className={fieldClass}
              />
            </label>

            <label className="block text-sm">
              Mountain Time Offset
              <select
                required
                value={offset}
                onChange={(event) => setOffset(event.target.value)}
                className={fieldClass}
              >
                <option value="">Select the applicable offset</option>
                <option value="-07:00">MST — Standard Time (UTC-7)</option>
                <option value="-06:00">MDT — Daylight Time (UTC-6)</option>
              </select>
            </label>

            <label className="block text-sm">
              Confirmed Location or Zoom Meeting Details
              <textarea
                required
                maxLength={2000}
                rows={4}
                value={meetingDetails}
                onChange={(event) => setMeetingDetails(event.target.value)}
                className={fieldClass}
                placeholder="Enter actual meeting arrangements and instructions."
              />
            </label>

            <p className="text-xs leading-6 text-slate-400">
              This records confirmed arrangements in the firm dashboard.
              It does not automatically create a Zoom meeting, send an
              email or issue a calendar invitation.
            </p>
          </div>
        )}

        <button
          type="submit"
          className="rounded-lg bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-600 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Editorial Decision"}
        </button>
      </fieldset>

      {error && (
        <p role="alert" className="mt-4 text-sm text-red-300">{error}</p>
      )}

      {message && (
        <p role="status" className="mt-4 text-sm text-teal-300">{message}</p>
      )}
    </form>
  );
}

export default function FirmMediaSubmissionsAdmin() {
  const { user } = useAuth();

  const [items, setItems] = useState<Submission[]>([]);
  const [firmNames, setFirmNames] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState<Status | "all">("pending");
  const [page, setPage] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError("");
    setItems([]);
    setFirmNames({});
    setSelectedId(null);
    setHasNext(false);

    async function load() {
      try {
        if (!user || !supabase) {
          throw new Error("Administrator authentication is required.");
        }

        const { data: administrator, error: roleError } =
          await supabase
            .from("admin_users")
            .select("role")
            .eq("user_id", user.id)
            .maybeSingle();

        if (roleError || administrator?.role !== "super_admin") {
          throw new Error("Super administrator access is required.");
        }

        let query = supabase
          .from("firm_media_submissions")
          .select(selectFields);

        if (filter !== "all") {
          query = query.eq("status", filter);
        }

        const { data, error: queryError } = await query
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .range(page * pageSize, page * pageSize + pageSize);

        if (queryError) {
          throw new Error("The media submission queue is currently unavailable.");
        }

        if (!active) return;

        const rows = (data ?? []) as Submission[];
        const currentPage = rows.slice(0, pageSize);

        setItems(currentPage);
        setHasNext(rows.length > pageSize);

        const firmIds = [...new Set(currentPage.map((item) => item.firm_id))];

        if (firmIds.length > 0) {
          const { data: firms } = await supabase
            .from("firms")
            .select("id,name")
            .in("id", firmIds);

          if (active && firms) {
            setFirmNames(
              Object.fromEntries(
                firms.map((firm) => [String(firm.id), String(firm.name)])
              )
            );
          }
        }
      } catch (failure) {
        if (active) {
          setError(
            failure instanceof Error
              ? failure.message
              : "Unable to load media submissions."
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
  }, [user?.id, filter, page, refresh]);

  function updateItem(item: Submission) {
    setItems((previous) =>
      previous.map((entry) => entry.id === item.id ? item : entry)
    );
  }

  const visibleItems = items.filter(
    (item) => filter === "all" || item.status === filter
  );

  return (
    <section
      aria-labelledby="firm-media-admin-title"
      className="mb-12 border-b border-slate-800 pb-12"
    >
      <div className="mb-6 rounded-2xl border border-slate-700 bg-gradient-to-br from-slate-900 to-[#0F2A43] p-6 sm:p-8">
        <ClipboardList className="mb-4 h-9 w-9 text-amber-300" />

        <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">
          EPBL Editorial Administration
        </p>

        <h2 id="firm-media-admin-title" className="mt-3 font-serif text-3xl font-semibold">
          Media &amp; Community Management
        </h2>

        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300">
          Review professional contributions, respond to law firms,
          manage editorial decisions and confirm interview arrangements.
        </p>
      </div>

      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <label className="block text-sm font-semibold">
          Submission Status
          <select
            value={filter}
            onChange={(event) => {
              setFilter(event.target.value as Status | "all");
              setPage(0);
            }}
            className={fieldClass}
          >
            <option value="all">All Submissions</option>
            {statuses.map((value) => (
              <option key={value} value={value}>{statusLabels[value]}</option>
            ))}
          </select>
        </label>

        <button
          type="button"
          disabled={loading}
          onClick={() => setRefresh((value) => value + 1)}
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

      {loading && <p role="status">Loading professional submissions...</p>}

      {!loading && !error && visibleItems.length === 0 && (
        <p className="rounded-xl border border-slate-700 p-6 text-sm text-slate-300">
          No matching submissions on this page.
        </p>
      )}

      {!loading && !error && (
        <div className="space-y-5">
          {visibleItems.map((item) => (
            <article key={item.id} className="rounded-xl border border-slate-700 bg-slate-900 p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
                    {requestLabels[item.request_type] ?? item.request_type}
                  </p>

                  <h3 className="mt-2 break-words text-lg font-semibold text-amber-300">
                    {item.title}
                  </h3>

                  <p className="mt-2 break-all text-sm text-slate-300">
                    Firm: {firmNames[item.firm_id] ?? item.firm_id}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    Received: {formatMountain(item.created_at)}
                  </p>
                </div>

                <span className="rounded-full border border-slate-600 px-3 py-1 text-xs font-semibold">
                  {statusLabels[item.status]}
                </span>
              </div>

              <button
                type="button"
                aria-expanded={selectedId === item.id}
                onClick={() => setSelectedId(
                  selectedId === item.id ? null : item.id
                )}
                className={`${buttonClass} mt-4`}
              >
                {selectedId === item.id ? "Close Review" : "Review Submission"}
              </button>

              {selectedId === item.id && (
                <div className="mt-5">
                  <div className="rounded-xl bg-slate-950 p-5">
                    <h4 className="mb-3 text-sm font-semibold text-slate-200">
                      Submitted Content
                    </h4>

                    <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-300">
                      {item.details}
                    </p>
                  </div>

                  {item.request_type === "interview" && (
                    <dl className="mt-5 grid gap-4 rounded-xl border border-slate-700 p-5 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-slate-400">Requested Format</dt>
                        <dd className="mt-1 font-medium">
                          {item.interview_format === "zoom" ? "Zoom" : "In Person"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">Topic</dt>
                        <dd className="mt-1">{item.interview_topic?.replace(/_/g, " ")}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">Preferred Date and Time</dt>
                        <dd className="mt-1">{item.preferred_date} · {item.preferred_time} MT</dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">Participants</dt>
                        <dd className="mt-1 break-words">{item.participants}</dd>
                      </div>
                    </dl>
                  )}

                  {(item.location || item.event_date) && (
                    <div className="mt-4 rounded-xl border border-slate-700 p-4 text-sm text-slate-300">
                      {item.event_date && <p>Event Date: {item.event_date}</p>}
                      {item.location && <p className="break-words">Location: {item.location}</p>}
                    </div>
                  )}

                  {item.confirmed_at && (
                    <p className="mt-4 text-sm text-teal-300">
                      Confirmed Interview: {formatMountain(item.confirmed_at)}
                    </p>
                  )}

                  <ModerationForm
                    key={item.id + ":" + item.updated_at}
                    item={item}
                    onSaved={updateItem}
                  />
                </div>
              )}
            </article>
          ))}

          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              disabled={page === 0}
              onClick={() => setPage((value) => Math.max(0, value - 1))}
              className={buttonClass}
            >
              Previous
            </button>

            <span className="text-sm text-slate-400">Page {page + 1}</span>

            <button
              type="button"
              disabled={!hasNext}
              onClick={() => setPage((value) => value + 1)}
              className={buttonClass}
            >
              Next
            </button>
          </div>
        </div>
      )}

      <p className="mt-6 text-xs leading-6 text-slate-400">
        Editorial approval does not automatically publish content.
        Responses and confirmed meeting details are visible to the
        submitting firm. Do not enter confidential internal notes here.
      </p>
    </section>
  );
}