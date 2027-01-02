import { useSeo } from "../hooks/use-seo";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Newspaper,
  PlayCircle,
  CalendarDays,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

const categories = [
  ["all", "All Stories"],
  ["attorney_insights", "Attorney Insights"],
  ["meet_the_attorney", "Meet the Attorney"],
  ["ask_an_attorney", "Ask an Attorney"],
  ["borderland_legal_brief", "Borderland Legal Brief"],
  ["community_spotlight", "Community Spotlight"],
  ["video_interview", "Video & Interviews"],
] as const;

export type LegalMediaCategory = typeof categories[number][0];
type Category = LegalMediaCategory;

type Story = {
  id: string;
  slug: string;
  media_type: string;
  title: string;
  excerpt: string;
  contributor_name: string | null;
  video_url: string | null;
  firm_id: string | null;
  firm_name: string | null;
  published_at: string;
};

type FullStory = Story & {
  body: string;
};

const fields =
  "id,slug,media_type,title,excerpt,contributor_name,video_url,firm_id,firm_name,published_at";

const pageSize = 12;

function categoryLabel(value: string) {
  return categories.find(([key]) => key === value)?.[1]
    ?? "Legal Media";
}

function publicationDate(value: string) {
  return new Date(value).toLocaleDateString("en-US", {
    timeZone: "America/Denver",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function safeVideoUrl(value: string | null) {
  if (!value) return null;

  return /^https:\/\/(www\.youtube\.com\/watch\?v=[A-Za-z0-9_-]{11}|youtu\.be\/[A-Za-z0-9_-]{11}|vimeo\.com\/[0-9]+)$/.test(value)
    ? value
    : null;
}

function StoryCard({
  story,
  featured,
}: {
  story: Story;
  featured: boolean;
}) {
  return (
    <article
      className={`group flex min-w-0 flex-col overflow-hidden rounded-2xl border shadow-sm transition hover:shadow-lg ${
        featured
          ? "border-[#D4A62A]/40 bg-[#0F2A43] text-white md:col-span-2 lg:col-span-3"
          : "border-slate-200 bg-white text-[#0F2A43]"
      }`}
    >
      <div className={`flex h-full flex-col ${
        featured ? "p-8 sm:p-12" : "p-6"
      }`}>
        <div className="flex flex-wrap items-center gap-3">
          {safeVideoUrl(story.video_url) ? (
            <PlayCircle className={`h-6 w-6 ${
              featured ? "text-amber-300" : "text-teal-700"
            }`} aria-hidden="true" />
          ) : (
            <Newspaper className={`h-6 w-6 ${
              featured ? "text-amber-300" : "text-teal-700"
            }`} aria-hidden="true" />
          )}

          <span className={`text-xs font-bold uppercase tracking-widest ${
            featured ? "text-amber-300" : "text-teal-700"
          }`}>
            {categoryLabel(story.media_type)}
          </span>

          {featured && (
            <span className="rounded-full border border-white/30 px-3 py-1 text-xs">
              Latest Story
            </span>
          )}
        </div>

        <h3 className={`mt-5 break-words font-serif font-semibold ${
          featured ? "max-w-4xl text-3xl sm:text-5xl" : "text-2xl"
        }`}>
          <Link
            to={`/legal-media/${story.slug}`}
            className="hover:underline"
          >
            {story.title}
          </Link>
        </h3>

        <p className={`mt-4 max-w-3xl whitespace-pre-wrap break-words leading-7 ${
          featured ? "text-slate-200" : "text-slate-600"
        }`}>
          {story.excerpt}
        </p>

        <div className={`mt-5 space-y-1 break-words text-xs ${
          featured ? "text-slate-300" : "text-slate-500"
        }`}>
          <p>
            By {story.contributor_name || "EPBL Editorial"}
          </p>

          {story.firm_name && (
            <p>{story.firm_name}</p>
          )}

          <p className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            {publicationDate(story.published_at)}
          </p>
        </div>

        <div className="mt-auto pt-7">
          <Link
            to={`/legal-media/${story.slug}`}
            className={`inline-flex items-center gap-2 rounded-lg px-5 py-3 text-sm font-bold transition ${
              featured
                ? "bg-[#D4A62A] text-[#071D2F] hover:bg-amber-300"
                : "bg-teal-50 text-teal-800 hover:bg-teal-100"
            }`}
          >
            {safeVideoUrl(story.video_url)
              ? "Explore Interview"
              : "Read Story"}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

function StoryResults({
  category,
  page,
  setPage,
}: {
  category: Category;
  page: number;
  setPage: (page: number) => void;
}) {
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [hasNext, setHasNext] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError(false);

    async function load() {
      try {
        if (!supabase) {
          throw new Error("Database unavailable.");
        }

        let query = supabase
          .from("published_legal_media")
          .select(fields);

        if (category !== "all") {
          query = query.eq("media_type", category);
        }

        const result = await query
          .order("published_at", { ascending: false })
          .order("id", { ascending: false })
          .range(page * pageSize, page * pageSize + pageSize);

        if (result.error) throw result.error;
        if (!active) return;

        const rows = (result.data ?? []) as Story[];

        setStories(rows.slice(0, pageSize));
        setHasNext(rows.length > pageSize);
      } catch {
        if (active) {
          setError(true);
          setStories([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [category, page, retry]);

  if (loading) {
    return (
      <p role="status" className="py-12 text-center text-slate-600">
        Loading Legal Media stories...
      </p>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
        <p role="status" className="text-slate-600">
          Legal Media stories are temporarily unavailable.
        </p>

        <button
          type="button"
          onClick={() => setRetry((value) => value + 1)}
          className="mt-4 font-semibold text-teal-800 underline"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <>
      {stories.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-teal-700" />

          <h3 className="mt-4 font-serif text-2xl font-semibold text-[#0F2A43]">
            {page === 0
              ? category === "all" ? "No Published Stories Yet" : `No Published Stories in ${categoryLabel(category)} Yet`
              : "No More Stories"}
          </h3>

          <p className="mx-auto mt-3 max-w-lg text-sm leading-7 text-slate-600">
            {page === 0
              ? "Explore another topic or read EPBL's legal education resources."
              : "Return to an earlier page to explore published stories."}
          </p>

          <Link
            to="/guides"
            className="mt-5 inline-flex items-center gap-2 font-semibold text-teal-800"
          >
            Explore Legal Education
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {stories.map((story, index) => (
            <StoryCard
              key={story.id}
              story={story}
              featured={category === "all" && page === 0 && index === 0}
            />
          ))}
        </div>
      )}

      {(page > 0 || hasNext) && (
        <nav
          aria-label="Publication pages"
          className="mt-8 flex items-center justify-center gap-4"
        >
          <button
            type="button"
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold disabled:opacity-40"
          >
            Previous
          </button>

          <span className="text-sm text-slate-600">
            Page {page + 1}
          </span>

          <button
            type="button"
            disabled={!hasNext}
            onClick={() => setPage(page + 1)}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold disabled:opacity-40"
          >
            Next
          </button>
        </nav>
      )}
    </>
  );
}

export default function LegalMediaLibrary({
  category,
  page,
  setPage,
  onCategoryChange,
}: {
  category: Category;
  page: number;
  setPage: (page: number) => void;
  onCategoryChange: (category: Category) => void;
}) {

  return (
    <section
      id="published-legal-media"
      aria-labelledby="published-media-heading"
      className="bg-[#F7F9FA] px-6 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl">
        <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
          Local Knowledge. Meaningful Conversations.
        </p>

        <h2
          id="published-media-heading"
          tabIndex={-1}
          className="mt-3 scroll-mt-6 font-serif text-4xl font-semibold text-[#0F2A43] focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700"
        >
          Latest from EPBL Legal Media
        </h2>

        <p className="mt-4 max-w-3xl leading-7 text-slate-600">
          Discover legal insights, professional perspectives,
          interviews and stories from our El Paso community.
        </p>

        <div
          aria-label="Filter stories by category"
          className="my-8 flex flex-wrap gap-2"
        >
          {categories.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={category === value}
              onClick={() => onCategoryChange(value)}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                category === value
                  ? "border-[#0F2A43] bg-[#0F2A43] text-white"
                  : "border-slate-300 bg-white text-[#0F2A43] hover:border-teal-600"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <StoryResults
          key={`${category}:${page}`}
          category={category}
          page={page}
          setPage={setPage}
        />
      </div>
    </section>
  );
}

function StoryPage({ slug }: { slug: string }) {
  const [story, setStory] = useState<FullStory | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        if (
          slug.length < 3 ||
          slug.length > 100 ||
          !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)
        ) {
          return;
        }

        if (!supabase) {
          throw new Error("Database unavailable.");
        }

        const result = await supabase
          .from("published_legal_media")
          .select(`${fields},body`)
          .eq("slug", slug)
          .maybeSingle();

        if (result.error) throw result.error;

        if (active) {
          setStory((result.data as FullStory | null) ?? null);
        }
      } catch {
        if (active) setError(true);
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [slug]);

  useSeo({
    title: story
      ? `${story.title} | EPBL Legal Media`
      : "EPBL Legal Media",
    description: story
      ? story.excerpt
      : "Explore published stories from EPBL Legal Media.",
    path: `/legal-media/${slug}`,
    canonical: Boolean(story),
    robots: "noindex, follow",
  });

  const videoUrl = safeVideoUrl(story?.video_url ?? null);

  return (
    <div className="min-h-screen bg-[#F7F9FA] text-[#0F2A43]">
      <header className="bg-[#071D2F] px-6 py-5 text-white">
        <nav
          aria-label="Legal Media navigation"
          className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4"
        >
          <Link to="/" className="font-serif text-xl font-semibold">
            El Paso's Best Lawyers
          </Link>

          <Link
            to="/legal-media"
            className="inline-flex items-center gap-2 text-sm font-semibold text-amber-300"
          >
            <ArrowLeft className="h-4 w-4" />
            Legal Media
          </Link>
        </nav>
      </header>

      <main>
        {loading ? (
          <p role="status" className="px-6 py-20 text-center">
            Loading story...
          </p>
        ) : error || !story ? (
          <section className="mx-auto max-w-3xl px-6 py-20 text-center">
            <h1 className="font-serif text-4xl font-semibold">
              {error ? "Story Temporarily Unavailable" : "Story Not Available"}
            </h1>

            <p className="mt-5 text-slate-600">
              {error
                ? "We could not retrieve this story."
                : "This publication may not be available or may have been withdrawn."}
            </p>

            <Link
              to="/legal-media"
              className="mt-8 inline-flex items-center gap-2 font-semibold text-teal-800"
            >
              <ArrowLeft className="h-4 w-4" />
              Return to Legal Media
            </Link>
          </section>
        ) : (
          <>
            <section className="bg-gradient-to-br from-[#071D2F] via-[#0F2A43] to-[#176B78] px-6 py-16 text-white sm:py-24">
              <div className="mx-auto max-w-4xl">
                <p className="text-xs font-bold uppercase tracking-widest text-amber-300">
                  {categoryLabel(story.media_type)}
                </p>

                <h1 className="mt-5 break-words font-serif text-4xl font-semibold leading-tight sm:text-6xl">
                  {story.title}
                </h1>

                <p className="mt-6 text-sm text-slate-200">
                  By {story.contributor_name || "EPBL Editorial"}
                </p>

                {story.firm_name && (
                  <p className="mt-2 text-sm text-slate-200">
                    {story.firm_name}
                  </p>
                )}

                <p className="mt-2 text-sm text-slate-300">
                  Published {publicationDate(story.published_at)}
                </p>
              </div>
            </section>

            <article className="mx-auto max-w-4xl px-6 py-12 sm:py-16">
              <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-12">
                <p className="whitespace-pre-wrap break-words text-xl font-medium leading-9 text-[#0F2A43]">
                  {story.excerpt}
                </p>

                {videoUrl && (
                  <div className="my-8 rounded-xl bg-[#0F2A43] p-6 text-white">
                    <PlayCircle className="h-9 w-9 text-amber-300" />

                    <h2 className="mt-4 font-serif text-2xl font-semibold">
                      Watch the Video
                    </h2>

                    <a
                      href={videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#D4A62A] px-5 py-3 text-sm font-bold text-[#071D2F]"
                    >
                      Watch on External Video Platform
                      <ArrowRight className="h-4 w-4" />
                    </a>
                  </div>
                )}

                <div className="mt-8 border-t border-slate-200 pt-8">
                  {story.body.split(/\n\s*\n/).map((paragraph, index) => (
                    <p
                      key={index}
                      className="mb-6 whitespace-pre-wrap break-words text-base leading-8 text-slate-700"
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>

                <aside className="mt-10 rounded-xl bg-slate-50 p-5 text-xs leading-6 text-slate-600">
                  This publication is provided for general information
                  and education, not individualized legal advice.
                  Publication does not establish an attorney-client
                  relationship or constitute a professional ranking
                  or endorsement.
                </aside>
              </div>

              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                <Link
                  to="/guides"
                  className="rounded-xl border border-slate-200 bg-white p-6"
                >
                  <BookOpen className="mb-3 h-6 w-6 text-teal-700" />
                  <strong>Explore Legal Education</strong>
                  <p className="mt-2 text-sm text-slate-600">
                    Understand your rights and legal options.
                  </p>
                </Link>

                <Link
                  to="/"
                  className="rounded-xl border border-slate-200 bg-white p-6"
                >
                  <ArrowRight className="mb-3 h-6 w-6 text-teal-700" />
                  <strong>Find a Local Attorney</strong>
                  <p className="mt-2 text-sm text-slate-600">
                    Explore law firms serving El Pasoans.
                  </p>
                </Link>
              </div>

              <Link
                to="/legal-media"
                className="mt-8 inline-flex items-center gap-2 font-semibold text-teal-800"
              >
                <ArrowLeft className="h-4 w-4" />
                All Legal Media Stories
              </Link>
            </article>
          </>
        )}
      </main>

      <footer className="bg-[#071D2F] px-6 py-10 text-center text-white">
        <p className="font-serif text-xl font-semibold">
          El Paso's Best Lawyers
        </p>

        <p className="mt-3 text-sm text-slate-300">
          Connecting People. Strengthening Community.
        </p>

        <Link
          to="/"
          className="mt-4 inline-block text-sm text-amber-300"
        >
          Return to Homepage
        </Link>
      </footer>
    </div>
  );
}

export function LegalMediaStory() {
  const { slug } = useParams<{ slug: string }>();

  return <StoryPage key={slug ?? ""} slug={slug ?? ""} />;
}

export function HomepageLegalMedia() {
  const [stories, setStories] = useState<Story[]>([]);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        if (!supabase) return;

        const result = await supabase
          .from("published_legal_media")
          .select(fields)
          .order("published_at", { ascending: false })
          .order("id", { ascending: false })
          .limit(3);

        if (result.error) throw result.error;

        if (active) {
          setStories((result.data ?? []) as Story[]);
        }
      } catch {
        if (active) setStories([]);
      }
    }

    const section = document.getElementById("legal-media-feature");
    let observer: IntersectionObserver | undefined;
    let started = false;

    const start = () => {
      if (!active || started) return;
      started = true;
      observer?.disconnect();
      void load();
    };

    if (
      section &&
      window.matchMedia("(max-width: 767px)").matches &&
      typeof IntersectionObserver !== "undefined"
    ) {
      observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) start();
      }, { rootMargin: "800px 0px" });

      observer.observe(section);
      section.addEventListener("focusin", start);
    } else {
      start();
    }

    return () => {
      active = false;
      observer?.disconnect();
      section?.removeEventListener("focusin", start);
    };
  }, []);

  if (stories.length === 0) return null;

  return (
    <div
      className="mx-auto mt-12 max-w-7xl px-6 lg:px-8"
      aria-labelledby="homepage-legal-media-heading"
    >
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4 border-t border-white/20 pt-10">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">
            The Latest Stories
          </p>

          <h3
            id="homepage-legal-media-heading"
            className="mt-3 font-serif text-3xl font-semibold text-white"
          >
            Perspectives That Matter
          </h3>

          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-200">
            Legal knowledge, professional insights and
            conversations for our El Paso community.
          </p>
        </div>

        <Link
          to="/legal-media"
          className="inline-flex items-center gap-2 rounded-lg border border-amber-300/60 px-5 py-3 text-sm font-semibold text-amber-200 transition hover:bg-white/10"
        >
          Explore All Stories
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {stories.map((story) => (
          <StoryCard
            key={story.id}
            story={story}
            featured={false}
          />
        ))}
      </div>
    </div>
  );
}
