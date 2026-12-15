import { useEffect, useRef, useState } from "react";
import {
  Newspaper,
  Plus,
  RefreshCw,
  Save,
  Eye,
  ShieldCheck,
  Video,
} from "lucide-react";

import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";

const mediaTypes = [
  ["attorney_insights", "Attorney Insights"],
  ["meet_the_attorney", "Meet the Attorney"],
  ["ask_an_attorney", "Ask an Attorney"],
  ["borderland_legal_brief", "Borderland Legal Brief"],
  ["community_spotlight", "Community Spotlight"],
  ["video_interview", "Video & Interviews"],
] as const;

type MediaType = typeof mediaTypes[number][0];

type Status = "draft" | "published" | "withdrawn";

type Publication = {
  id: string;
  firm_id: string | null;
  source_submission_id: string | null;
  slug: string;
  media_type: MediaType;
  title: string;
  excerpt: string;
  body: string;
  contributor_name: string | null;
  video_url: string | null;
  internal_notes: string | null;
  status: Status;
  editorial_confirmed: boolean;
  created_at: string;
  updated_at: string;
  published_at: string | null;
};

type FirmOption = {
  id: string;
  name: string;
};

type SourceOption = {
  id: string;
  firm_id: string;
  title: string;
  request_type: string;
  status: string;
};

type Draft = {
  firm_id: string;
  source_submission_id: string;
  slug: string;
  media_type: MediaType;
  title: string;
  excerpt: string;
  body: string;
  contributor_name: string;
  video_url: string;
  internal_notes: string;
};

const selectFields =
  "id,firm_id,source_submission_id,slug,media_type,title,excerpt,body,contributor_name,video_url,internal_notes,status,editorial_confirmed,created_at,updated_at,published_at";

const emptyDraft: Draft = {
  firm_id: "",
  source_submission_id: "",
  slug: "",
  media_type: "attorney_insights",
  title: "",
  excerpt: "",
  body: "",
  contributor_name: "",
  video_url: "",
  internal_notes: "",
};

const statusLabels: Record<Status, string> = {
  draft: "Draft",
  published: "Published",
  withdrawn: "Withdrawn",
};

const pageSize = 25;

const inputClass =
  "mt-2 w-full rounded-lg border border-slate-600 bg-slate-950 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-teal-400 focus:outline-none";

const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-600 px-4 py-3 text-sm font-semibold transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50";

function slugify(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100)
    .replace(/-+$/g, "");
}

function toDraft(item: Publication): Draft {
  return {
    firm_id: item.firm_id ?? "",
    source_submission_id: item.source_submission_id ?? "",
    slug: item.slug,
    media_type: item.media_type,
    title: item.title,
    excerpt: item.excerpt,
    body: item.body,
    contributor_name: item.contributor_name ?? "",
    video_url: item.video_url ?? "",
    internal_notes: item.internal_notes ?? "",
  };
}

function formatDate(value: string | null) {
  if (!value) return "Not published";

  return new Date(value).toLocaleString("en-US", {
    timeZone: "America/Denver",
    dateStyle: "medium",
    timeStyle: "short",
  }) + " MT";
}

function Studio({ userId }: { userId: string }) {
  const [items, setItems] = useState<Publication[]>([]);
  const [firms, setFirms] = useState<FirmOption[]>([]);
  const [sources, setSources] = useState<SourceOption[]>([]);
  const [selected, setSelected] = useState<Publication | null>(null);
  const [draft, setDraft] = useState<Draft>({ ...emptyDraft });

  const [filter, setFilter] = useState<Status | "all">("all");
  const [page, setPage] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [refresh, setRefresh] = useState(0);

  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const savingRef = useRef(false);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setReady(false);
    setError("");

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

        if (roleError || administrator?.role !== "super_admin") {
          throw new Error("Super administrator access required.");
        }

        let query = supabase
          .from("legal_media_publications")
          .select(selectFields);

        if (filter !== "all") {
          query = query.eq("status", filter);
        }

        const [publications, firmResult, sourceResult] =
          await Promise.all([
            query
              .order("updated_at", { ascending: false })
              .order("id", { ascending: false })
              .range(page * pageSize, page * pageSize + pageSize),

            supabase
              .from("firms")
              .select("id,name")
              .eq("approved", true)
              .eq("is_active", true)
              .eq("status", "active")
              .order("name")
              .limit(500),

            supabase
              .from("firm_media_submissions")
              .select("id,firm_id,title,request_type,status")
              .eq("status", "approved")
              .order("created_at", { ascending: false })
              .limit(500),
          ]);

        if (!active) return;

        if (
          publications.error ||
          firmResult.error ||
          sourceResult.error
        ) {
          throw new Error(
            "Publishing data could not be loaded. Refresh before editing."
          );
        }

        const rows = (publications.data ?? []) as Publication[];

        setItems(rows.slice(0, pageSize));
        setHasNext(rows.length > pageSize);
        setFirms((firmResult.data ?? []) as FirmOption[]);
        setSources((sourceResult.data ?? []) as SourceOption[]);
        setReady(true);
      } catch (failure) {
        if (active) {
          setItems([]);
          setError(
            failure instanceof Error
              ? failure.message
              : "Unable to load publishing studio."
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

  function canDiscard() {
    return !dirty || window.confirm(
      "Discard unsaved editorial changes?"
    );
  }

  function openPublication(item: Publication | null) {
    if (saving || !canDiscard()) return;

    setSelected(item);
    setDraft(item ? toDraft(item) : { ...emptyDraft });
    setDirty(false);
    setConfirmed(false);
    setPreview(false);
    setError("");
    setMessage("");
  }

  function changeField<K extends keyof Draft>(
    key: K,
    value: Draft[K]
  ) {
    setDraft((current) => ({
      ...current,
      [key]: value,
    }));

    setDirty(true);
    setConfirmed(false);
  }

  function changeFirm(firmId: string) {
    setDraft((current) => ({
      ...current,
      firm_id: firmId,
      source_submission_id: "",
    }));

    setDirty(true);
    setConfirmed(false);
  }

  async function save(status: Status) {
    if (!supabase || !ready || savingRef.current || loading) return;

    setError("");
    setMessage("");

    const withdrawing = status === "withdrawn";

    if (withdrawing) {
      if (!selected || selected.status !== "published" || dirty) {
        setError(
          "Withdrawal requires a saved published article. Discard unsaved edits first."
        );
        return;
      }

      if (!window.confirm(
        "Withdraw this article from the public website?"
      )) return;
    } else {
      if (
        draft.title.trim().length < 5 ||
        draft.excerpt.trim().length < 20 ||
        draft.body.trim().length < 30
      ) {
        setError(
          "Provide a title of at least 5 characters, summary of 20 characters and article body of 30 characters."
        );
        return;
      }

      if (
        draft.slug.length < 3 ||
        draft.slug.length > 100 ||
        !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(draft.slug)
      ) {
        setError("Enter a valid lowercase article URL slug.");
        return;
      }

      if (
        draft.video_url.trim() &&
        !/^https:\/\/(www\.youtube\.com\/watch\?v=[A-Za-z0-9_-]{11}|youtu\.be\/[A-Za-z0-9_-]{11}|vimeo\.com\/[0-9]+)$/.test(
          draft.video_url.trim()
        )
      ) {
        setError(
          "Use a supported YouTube or Vimeo video URL without extra tracking parameters."
        );
        return;
      }

      if (selected?.status === "published" && status === "draft") {
        setError(
          "Withdraw a published article before returning it to draft status."
        );
        return;
      }

      if (status === "published") {
        if (!confirmed) {
          setError("Complete the editorial confirmation before publishing.");
          return;
        }

        if (
          draft.firm_id &&
          !firms.some((firm) => firm.id === draft.firm_id)
        ) {
          setError("The attributed firm is not currently eligible.");
          return;
        }

        if (
          draft.source_submission_id &&
          !sources.some((source) =>
            source.id === draft.source_submission_id &&
            source.firm_id === draft.firm_id
          )
        ) {
          setError("The linked source must be approved and belong to the selected firm.");
          return;
        }

        if (!window.confirm(
          "Publish this finished content on EPBL Legal Media?"
        )) return;
      }
    }

    const payload = {
          firm_id: draft.firm_id || null,
          source_submission_id: draft.source_submission_id || null,
          slug: draft.slug,
          media_type: draft.media_type,
          title: draft.title.trim(),
          excerpt: draft.excerpt.trim(),
          body: draft.body.trim(),
          contributor_name: draft.contributor_name.trim() || null,
          video_url: draft.video_url.trim() || null,
          internal_notes: draft.internal_notes.trim() || null,
          status,
          editorial_confirmed: status === "published" && confirmed,
        };

    savingRef.current = true;
    setSaving(true);

    try {
      const { data: auth, error: authError } =
        await supabase.auth.getUser();

      if (authError || auth.user?.id !== userId) {
        throw new Error("Administrator session changed. Sign in again.");
      }

      const result = selected
        ? await supabase
            .from("legal_media_publications")
            .update(withdrawing ? { status: "withdrawn" } : payload)
            .eq("id", selected.id)
            .eq("updated_at", selected.updated_at)
            .select(selectFields)
            .maybeSingle()
        : await supabase
            .from("legal_media_publications")
            .insert(payload)
            .select(selectFields)
            .single();

      if (result.error || !result.data) {
        setReady(false);

        throw new Error(
          result.error?.code === "23505"
            ? "This URL slug is already in use. Refresh the studio before retrying."
            : "The editorial save could not be confirmed. Refresh and reopen the publication before retrying."
        );
      }

      const saved = result.data as Publication;

      setSelected(saved);
      setDraft(toDraft(saved));
      setDirty(false);
      setConfirmed(false);

      setMessage(
        saved.status === "published"
          ? "Publication saved with published status."
          : saved.status === "withdrawn"
            ? "Publication withdrawn successfully."
            : "Private editorial draft saved."
      );

      setPage(0);
      setRefresh((value) => value + 1);
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Unable to confirm editorial save."
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  const disabled = !ready || loading || saving;

  const availableSources = sources.filter(
    (source) => source.firm_id === draft.firm_id
  );

  const firmName = firms.find(
    (firm) => firm.id === draft.firm_id
  )?.name;

  return (
    <section
      aria-labelledby="legal-media-studio-title"
      className="mb-12 border-b border-slate-800 pb-12"
    >
      <header className="rounded-2xl border border-slate-700 bg-gradient-to-br from-[#071D2F] via-[#0F2A43] to-[#176B78] p-7 sm:p-10">
        <Newspaper className="h-10 w-10 text-amber-300" />

        <p className="mt-5 text-xs font-semibold uppercase tracking-widest text-amber-300">
          EPBL Editorial Control Center
        </p>

        <h2
          id="legal-media-studio-title"
          className="mt-3 font-serif text-4xl font-semibold text-white"
        >
          Legal Media Publishing Studio
        </h2>

        <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-200">
          Create educational articles, attorney features,
          interviews and community stories for El Pasoans.
          Private submissions are never published automatically.
        </p>
      </header>

      <div className="my-6 flex flex-wrap gap-3">
        <button
          type="button"
          disabled={disabled}
          onClick={() => openPublication(null)}
          className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          New Publication
        </button>

        <button
          type="button"
          disabled={saving || loading}
          onClick={() => {
            if (!canDiscard()) return;

            setSelected(null);
            setDraft({ ...emptyDraft });
            setDirty(false);
            setConfirmed(false);
            setPreview(false);
            setMessage("");
            setRefresh((value) => value + 1);
          }}
          className={buttonClass}
        >
          <RefreshCw className="h-4 w-4" />
          Refresh Studio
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

      <div className="grid gap-6 xl:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="min-w-0 rounded-xl border border-slate-700 bg-slate-900 p-5">
          <h3 className="text-lg font-semibold text-white">
            Editorial Library
          </h3>

          <label className="mt-4 block text-sm">
            Filter by status
            <select
              className={inputClass}
              value={filter}
              disabled={saving || loading}
              onChange={(event) => {
                setFilter(event.target.value as Status | "all");
                setPage(0);
              }}
            >
              <option value="all">All Publications</option>
              {Object.entries(statusLabels).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </label>

          <div className="mt-5 space-y-3">
            {loading && <p role="status">Loading publications...</p>}

            {!loading && ready && items.length === 0 && (
              <p className="text-sm text-slate-400">
                No publications in this view.
              </p>
            )}

            {!loading && ready && items.map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={saving}
                onClick={() => openPublication(item)}
                className={`w-full rounded-lg border p-4 text-left ${
                  selected?.id === item.id
                    ? "border-teal-400 bg-teal-950"
                    : "border-slate-700 bg-slate-950 hover:border-slate-500"
                }`}
              >
                <span className="block break-words text-sm font-semibold">
                  {item.title}
                </span>

                <span className="mt-2 block text-xs text-slate-400">
                  {statusLabels[item.status]}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-5 flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={page === 0 || saving || loading}
              onClick={() => setPage((value) => value - 1)}
              className={buttonClass}
            >
              Prev
            </button>

            <span className="text-xs">Page {page + 1}</span>

            <button
              type="button"
              disabled={!hasNext || saving || loading}
              onClick={() => setPage((value) => value + 1)}
              className={buttonClass}
            >
              Next
            </button>
          </div>
        </aside>

        <div className="min-w-0 rounded-xl border border-slate-700 bg-slate-900 p-5 sm:p-7">
          <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-serif text-2xl font-semibold">
                {selected ? "Edit Publication" : "Create Publication"}
              </h3>

              <p className="mt-2 text-sm text-slate-400">
                {selected
                  ? statusLabels[selected.status]
                  : "New private editorial draft"}
                {dirty ? " - Unsaved changes" : ""}
              </p>

              {selected?.published_at && (
                <p className="mt-1 text-xs text-slate-400">
                  Published: {formatDate(selected.published_at)}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setPreview((value) => !value)}
              className={buttonClass}
            >
              <Eye className="h-4 w-4" />
              {preview ? "Return to Editor" : "Preview"}
            </button>
          </div>

          {preview ? (
            <article className="rounded-xl bg-white p-7 text-slate-800">
              <p className="text-xs font-semibold uppercase tracking-widest text-teal-700">
                {mediaTypes.find(([key]) => key === draft.media_type)?.[1]}
              </p>

              <h2 className="mt-4 break-words font-serif text-3xl font-semibold text-[#0F2A43]">
                {draft.title || "Untitled publication"}
              </h2>

              <p className="mt-3 text-sm text-slate-600">
                {draft.contributor_name || "EPBL Editorial"}
                {firmName ? ` | ${firmName}` : ""}
              </p>

              <p className="mt-6 whitespace-pre-wrap break-words font-medium leading-7">
                {draft.excerpt}
              </p>

              <div className="mt-6 border-t pt-6 whitespace-pre-wrap break-words leading-8">
                {draft.body}
              </div>

              {draft.video_url && (
                <p className="mt-6 break-all text-sm text-teal-700">
                  Video: {draft.video_url}
                </p>
              )}

              <p className="mt-8 border-t pt-4 text-xs text-slate-500">
                Private editorial preview. Not a public publication.
              </p>
            </article>
          ) : (
            <fieldset disabled={disabled} className="space-y-6 disabled:opacity-60">
              <div className="grid gap-5 md:grid-cols-2">
                <label className="block text-sm font-semibold">
                  Editorial Category
                  <select
                    value={draft.media_type}
                    className={inputClass}
                    onChange={(event) =>
                      changeField("media_type", event.target.value as MediaType)
                    }
                  >
                    {mediaTypes.map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </label>

                <label className="block text-sm font-semibold">
                  Contributor / Byline
                  <input
                    className={inputClass}
                    maxLength={180}
                    value={draft.contributor_name}
                    onChange={(event) =>
                      changeField("contributor_name", event.target.value)
                    }
                    placeholder="Attorney name or EPBL Editorial"
                  />
                </label>

                <label className="block text-sm font-semibold">
                  Attributed Firm (optional)
                  <select
                    value={draft.firm_id}
                    className={inputClass}
                    onChange={(event) => changeFirm(event.target.value)}
                  >
                    <option value="">Independent EPBL publication</option>

                    {draft.firm_id &&
                      !firms.some((firm) => firm.id === draft.firm_id) && (
                        <option value={draft.firm_id} disabled>
                          Existing firm - currently unavailable
                        </option>
                      )}

                    {firms.map((firm) => (
                      <option key={firm.id} value={firm.id}>
                        {firm.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-sm font-semibold">
                  Approved Source Submission (optional)
                  <select
                    value={draft.source_submission_id}
                    disabled={!draft.firm_id}
                    className={inputClass}
                    onChange={(event) =>
                      changeField("source_submission_id", event.target.value)
                    }
                  >
                    <option value="">No linked submission</option>

                    {draft.source_submission_id &&
                      !availableSources.some(
                        (source) => source.id === draft.source_submission_id
                      ) && (
                        <option value={draft.source_submission_id} disabled>
                          Existing source - not currently approved
                        </option>
                      )}

                    {availableSources.map((source) => (
                      <option key={source.id} value={source.id}>
                        {source.title} ({source.request_type})
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block text-sm font-semibold">
                Publication Title
                <input
                  className={inputClass}
                  maxLength={180}
                  value={draft.title}
                  onChange={(event) =>
                    changeField("title", event.target.value)
                  }
                  placeholder="Enter your article or feature headline"
                />
              </label>

              <div>
                <label className="block text-sm font-semibold">
                  Article URL Slug
                  <input
                    className={inputClass}
                    maxLength={100}
                    readOnly={Boolean(selected?.published_at)}
                    value={draft.slug}
                    onChange={(event) =>
                      changeField("slug", event.target.value)
                    }
                    placeholder="your-article-title"
                  />
                </label>

                {!selected?.published_at && (
                  <button
                    type="button"
                    onClick={() => changeField("slug", slugify(draft.title))}
                    className="mt-2 text-xs font-semibold text-teal-300"
                  >
                    Generate from title
                  </button>
                )}

                <p className="mt-2 break-all text-xs text-slate-400">
                  /legal-media/{draft.slug || "article-url"}
                  {selected?.published_at ? " (locked)" : ""}
                </p>
              </div>

              <label className="block text-sm font-semibold">
                Story Summary
                <textarea
                  className={inputClass}
                  rows={3}
                  maxLength={500}
                  value={draft.excerpt}
                  onChange={(event) =>
                    changeField("excerpt", event.target.value)
                  }
                  placeholder="A compelling introduction for the homepage and media library."
                />
                <span className="mt-1 block text-right text-xs text-slate-400">
                  {draft.excerpt.length} / 500
                </span>
              </label>

              <label className="block text-sm font-semibold">
                Full Article / Interview Transcript
                <textarea
                  className={inputClass}
                  rows={18}
                  maxLength={30000}
                  value={draft.body}
                  onChange={(event) =>
                    changeField("body", event.target.value)
                  }
                  placeholder="Write your finished editorial content here..."
                />
                <span className="mt-1 block text-right text-xs text-slate-400">
                  {draft.body.length.toLocaleString()} / 30,000
                </span>
              </label>

              <label className="block text-sm font-semibold">
                <span className="flex items-center gap-2">
                  <Video className="h-5 w-5 text-teal-300" />
                  YouTube or Vimeo Video (optional)
                </span>

                <input
                  className={inputClass}
                  value={draft.video_url}
                  onChange={(event) =>
                    changeField("video_url", event.target.value)
                  }
                  placeholder="https://www.youtube.com/watch?v=..."
                />
              </label>

              <label className="block text-sm font-semibold">
                Private Editorial Notes
                <textarea
                  className={inputClass}
                  rows={4}
                  maxLength={4000}
                  value={draft.internal_notes}
                  onChange={(event) =>
                    changeField("internal_notes", event.target.value)
                  }
                  placeholder="Source verification, permissions and editorial notes. Never public."
                />
              </label>

              <div className="rounded-xl border border-teal-800 bg-teal-950/40 p-5">
                <div className="mb-3 flex items-center gap-2 text-teal-200">
                  <ShieldCheck className="h-5 w-5" />
                  <strong>Editorial Confirmation</strong>
                </div>

                <label className="flex items-start gap-3 text-sm leading-6 text-slate-200">
                  <input
                    type="checkbox"
                    checked={confirmed}
                    onChange={(event) =>
                      setConfirmed(event.target.checked)
                    }
                    className="mt-1 h-4 w-4 shrink-0 accent-teal-600"
                  />

                  <span>
                    I have reviewed this finished content for accuracy,
                    appropriate attribution, contributor permissions,
                    recording and publication rights where applicable,
                    confidentiality, and misleading legal claims.
                  </span>
                </label>
              </div>
            </fieldset>
          )}

          <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-700 pt-6">
            {selected?.status !== "published" && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => void save("draft")}
                className={buttonClass}
              >
                <Save className="h-4 w-4" />
                Save Private Draft
              </button>
            )}

            <button
              type="button"
              disabled={disabled || !confirmed}
              onClick={() => void save("published")}
              className="rounded-lg bg-teal-700 px-6 py-3 text-sm font-semibold text-white hover:bg-teal-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {selected?.status === "published"
                ? "Publish Updated Article"
                : "Publish Article"}
            </button>

            {selected?.status === "published" && (
              <button
                type="button"
                disabled={disabled || dirty}
                onClick={() => void save("withdrawn")}
                className="rounded-lg border border-red-700 px-5 py-3 text-sm font-semibold text-red-200 disabled:opacity-50"
              >
                Withdraw Publication
              </button>
            )}
          </div>

          {saving && (
            <p role="status" className="mt-4 text-sm text-teal-300">
              Saving editorial publication...
            </p>
          )}

          <p className="mt-5 text-xs leading-6 text-slate-400">
            Publishing changes the editorial database status.
            Public display requires the connected Legal Media pages.
            This studio does not send emails, create video recordings,
            or automatically publish private firm submissions.
          </p>
        </div>
      </div>
    </section>
  );
}

export default function LegalMediaStudio() {
  const { user } = useAuth();

  if (!user) return null;

  return <Studio key={user.id} userId={user.id} />;
}