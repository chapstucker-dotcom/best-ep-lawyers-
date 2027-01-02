import "./LegalMediaIcons.css";
import { useSeo } from "../hooks/use-seo";
import { useState } from "react";
import ArticleCard from "../components/ArticleCard";
import { articles } from "../data/articles";

const legalMediaSeo = {
  title: "El Paso Legal Media | EPBL",
  description: "Explore legal education, attorney perspectives, interviews, community stories and local legal developments through EPBL Legal Media.",
  path: "/legal-media/",
  robots: "index, follow, max-image-preview:large",
};

import LegalMediaLibrary, { type LegalMediaCategory } from "../components/LegalMediaLibrary";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Mic2,
  MessageCircle,
  Newspaper,
  HeartHandshake,
  Video,
} from "lucide-react";
import Footer from "../components/Footer";

const mediaSections = [
  {
    icon: BookOpen,
    title: "Attorney Insights",
    category: "attorney_insights" as const,
    description: "Legal perspectives, educational articles and professional insights from local attorneys.",
  },
  {
    icon: Mic2,
    title: "Meet the Attorney",
    category: "meet_the_attorney" as const,
    description: "Discover the people, personalities and values behind El Paso's law firms.",
  },
  {
    icon: MessageCircle,
    title: "Ask an Attorney",
    category: "ask_an_attorney" as const,
    description: "Educational discussions addressing common legal questions facing our community.",
  },
  {
    icon: Newspaper,
    title: "Borderland Legal Brief",
    category: "borderland_legal_brief" as const,
    description: "Local legal developments, community issues and important public information.",
  },
  {
    icon: HeartHandshake,
    title: "Community Spotlight",
    category: "community_spotlight" as const,
    description: "Discover organizations, initiatives and people making a difference across El Paso.",
  },
  {
    icon: Video,
    title: "Video & Interviews",
    category: "video_interview" as const,
    description: "Conversations, educational videos and interviews with local legal professionals.",
  },
];

const featuredGuideSlugs = [
  "el-paso-traffic-crash-statistics",
  "how-to-choose-a-lawyer-el-paso",
  "unpaid-wages-el-paso-texas",
];

const featuredGuides = featuredGuideSlugs.flatMap((slug) =>
  articles.filter((article) => article.slug === slug)
);

export default function LegalMedia() {
  useSeo(legalMediaSeo);
  const [category, setCategory] = useState<LegalMediaCategory>("all");
  const [page, setPage] = useState(0);

  function selectCategory(value: LegalMediaCategory) {
    setCategory(value);
    setPage(0);
  }

  function exploreCategory(value: LegalMediaCategory) {
    selectCategory(value);
    const heading = document.getElementById("published-media-heading");
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: "start" });
  }
  return (
    <div className="min-h-screen bg-[#F5F7FA]">
      <header className="max-sm:[overflow-wrap:anywhere] bg-[#071D2F] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5 px-6 py-5">
          <Link to="/" className="flex items-center gap-3">
            <img
              src="/logo-header-168.webp" width={48} height={48}
              alt="El Paso's Best Lawyers emblem"
              className="h-12 w-12 rounded-full object-contain"
            />
            <span>
              <span className="block font-serif text-xl font-semibold">
                El Paso&apos;s Best Lawyers
              </span>
              <span className="text-xs text-slate-300">
                Connecting People. Strengthening Community.
              </span>
            </span>
          </Link>

          <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-5 text-sm font-semibold">
            <Link to="/" className="hover:text-[#D4A62A]">Home</Link>
            <Link to="/#search" className="hover:text-[#D4A62A]">Find Lawyers</Link>
            <Link to="/guides" className="hover:text-[#D4A62A]">Legal Education</Link>
            <Link to="/community-legal-resources" className="hover:text-[#D4A62A]">Community</Link>
            <Link to="/for-law-firms" className="rounded-lg border border-[#D4A62A] px-4 py-2 text-[#F3D68C]">
              For Law Firms
            </Link>
            <Link to="/login" className="hover:text-[#D4A62A]">Login</Link>
          </nav>
        </div>
      </header>

      <main className="min-w-0 max-sm:[overflow-wrap:anywhere]">
        <section className="bg-gradient-to-br from-[#071D2F] via-[#0F2A43] to-[#176B78] px-6 py-20 text-white sm:py-28">
          <div className="mx-auto max-w-7xl">
            <p className="mb-5 text-sm font-semibold uppercase tracking-[0.25em] text-[#F3D68C]">
              EPBL Legal Media
            </p>
            <h1 className="max-w-4xl break-words font-serif text-4xl font-semibold leading-tight min-[375px]:text-5xl sm:text-7xl">
              The Legal Conversation Starts Here.
            </h1>
            <p className="mt-6 max-w-3xl text-lg leading-8 text-slate-200">
              Connecting El Pasoans with legal knowledge, professional
              perspectives, community stories and meaningful conversations.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#published-legal-media"
                className="inline-flex items-center justify-center gap-3 rounded-xl bg-[#D4A62A] px-6 py-4 text-center font-bold text-[#071D2F] transition hover:bg-[#F3D68C] focus-visible:ring-2 focus-visible:ring-white"
              >
                Explore Published Stories
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </a>
              <a
                href="#featured-legal-guides"
                className="inline-flex items-center justify-center gap-3 rounded-xl border border-white/50 px-6 py-4 text-center font-bold text-white hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white"
              >
                Read Legal Guides
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>

        <section
          id="featured-legal-guides"
          aria-labelledby="featured-guides-heading"
          className="mx-auto max-w-7xl scroll-mt-6 px-6 py-12 sm:py-16"
        >
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-3xl">
              <h2 id="featured-guides-heading" className="font-serif text-3xl font-semibold text-[#0F2A43] sm:text-4xl">
                El Paso Legal Guides
              </h2>
              <p className="mt-3 leading-7 text-slate-600">
                Explore practical legal education and local research from the EPBL guide library.
              </p>
            </div>
            <Link to="/guides/" className="inline-flex items-center gap-2 font-bold text-teal-800 hover:underline focus-visible:ring-2 focus-visible:ring-teal-700">
              All Legal Guides <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredGuides.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        </section>

        <LegalMediaLibrary
          category={category}
          page={page}
          setPage={setPage}
          onCategoryChange={selectCategory}
        />

        <section className="mx-auto max-w-7xl px-6 py-16 sm:py-24">
          <div className="mb-12 max-w-3xl">
            <h2 className="font-serif text-4xl font-semibold text-[#0F2A43]">
              Explore by Topic
            </h2>
            <p className="mt-4 leading-7 text-slate-600">
              Choose a topic to browse available, approved publications.
            </p>
          </div>

          <div data-epbl-media-grid="true" className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {mediaSections.map(({ icon: Icon, title, description, category: topic }) => (
              <article key={title} className="flex min-h-[260px] flex-col rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
                <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F8F0DD] text-[#0F2A43]">
                  <Icon className="h-8 w-8" aria-hidden="true" />
                </div>
                <h3 className="font-serif text-2xl font-semibold text-[#0F2A43]">
                  {title}
                </h3>
                <p className="mt-3 flex-1 leading-7 text-slate-600">
                  {description}
                </p>
                <button
                  type="button"
                  aria-controls="published-legal-media"
                  onClick={() => exploreCategory(topic)}
                  className="mt-5 inline-flex items-center gap-2 self-start rounded-lg font-semibold text-teal-800 hover:underline focus-visible:ring-2 focus-visible:ring-teal-700"
                >
                  Browse {title}
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
              </article>
            ))}
          </div>
        </section>

        <section className="bg-white px-6 py-16">
          <div className="mx-auto max-w-7xl rounded-3xl bg-[#0F2A43] p-8 text-white sm:p-12">
            <h2 className="font-serif text-3xl font-semibold sm:text-4xl">
              Be Part of the Conversation
            </h2>
            <p className="mt-4 max-w-3xl leading-7 text-slate-200">
              Local attorneys and law firms can propose educational articles,
              interviews and community stories for editorial review through
              the Media &amp; Community section of their firm dashboard.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/for-law-firms/"
                className="inline-flex items-center gap-3 rounded-xl bg-[#D4A62A] px-6 py-3 font-bold text-[#071D2F] focus-visible:ring-2 focus-visible:ring-white"
              >
                For Law Firms
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-3 rounded-xl border border-white/50 px-6 py-3 font-bold text-white hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white"
              >
                Firm Sign In
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-6 py-8 text-sm leading-6 text-slate-600">
          Editorial and educational content is provided for general
          information, not legal advice. Participation does not imply
          endorsement or professional ranking.
        </section>
      </main>

      <Footer />
    </div>
  );
}