import "./LegalMediaIcons.css";
import { useSeo } from "../hooks/use-seo";

const legalMediaSeo = {
  title: "El Paso Legal Media | EPBL",
  description: "Explore legal education, attorney perspectives, interviews, community stories and local legal developments through EPBL Legal Media.",
  path: "/legal-media/",
  robots: "index, follow, max-image-preview:large",
};

import LegalMediaLibrary from "../components/LegalMediaLibrary";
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
    description: "Legal perspectives, educational articles and professional insights from local attorneys.",
  },
  {
    icon: Mic2,
    title: "Meet the Attorney",
    description: "Discover the people, personalities and values behind El Paso's law firms.",
  },
  {
    icon: MessageCircle,
    title: "Ask an Attorney",
    description: "Educational discussions addressing common legal questions facing our community.",
  },
  {
    icon: Newspaper,
    title: "Borderland Legal Brief",
    description: "Local legal developments, community issues and important public information.",
  },
  {
    icon: HeartHandshake,
    title: "Community Spotlight",
    description: "Discover organizations, initiatives and people making a difference across El Paso.",
  },
  {
    icon: Video,
    title: "Video & Interviews",
    description: "Conversations, educational videos and interviews with local legal professionals.",
  },
];

export default function LegalMedia() {
  useSeo(legalMediaSeo);
  return (
    <div className="min-h-screen bg-[#F5F7FA]">
      <header className="max-sm:[overflow-wrap:anywhere] bg-[#071D2F] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5 px-6 py-5">
          <Link to="/" className="flex items-center gap-3">
            <img
              src="/logo.png"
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
            <Link
              to="/guides"
              className="mt-8 inline-flex items-center gap-3 rounded-xl bg-[#D4A62A] px-7 py-4 font-bold text-[#071D2F] transition hover:bg-[#F3D68C]"
            >
              Explore Legal Education
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        </section>

      <LegalMediaLibrary />

        <section className="mx-auto max-w-7xl px-6 py-16 sm:py-24">
          <div className="mb-12 max-w-3xl">
            <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-teal-700">
              Information. Education. Community.
            </p>
            <h2 className="font-serif text-4xl font-semibold text-[#0F2A43]">
              A New Voice for El Paso
            </h2>
            <p className="mt-4 leading-7 text-slate-600">
              Our editorial and multimedia sections are being developed.
              Explore the topics we plan to cover as published content
              becomes available.
            </p>
          </div>

          <div data-epbl-media-grid="true" className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {mediaSections.map(({ icon: Icon, title, description }) => (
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
                <p className="mt-5 text-sm font-medium text-slate-500">
                  Upcoming content
                </p>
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
              We are building opportunities for local attorneys and law
              firms to contribute educational articles, participate in
              interviews and share their knowledge with El Pasoans.
            </p>
            <Link
              to="/for-law-firms"
              className="mt-7 inline-flex items-center gap-3 rounded-xl bg-[#D4A62A] px-6 py-3 font-bold text-[#071D2F]"
            >
              Learn More
              <ArrowRight className="h-4 w-4" />
            </Link>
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