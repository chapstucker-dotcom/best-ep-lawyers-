import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Building2,
  CheckCircle2,
  Crown,
  Globe2,
  HeartHandshake,
  MessageSquare,
  Mic,
  Newspaper,
  Phone,
  Scale,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";

import BusinessLeadForm from "@/components/BusinessLeadForm";
import { useSeo } from "../hooks/use-seo";

const pillars = [
  {
    icon: Search,
    title: "Attorney Discovery",
    description:
      "Help El Pasoans discover your practice while researching their legal needs.",
  },
  {
    icon: BookOpen,
    title: "Legal Education",
    description:
      "Be part of a platform designed to help our community better understand its legal options.",
  },
  {
    icon: Newspaper,
    title: "Legal Media",
    description:
      "Contribute professional perspectives, educational articles and interview ideas for editorial consideration.",
  },
  {
    icon: HeartHandshake,
    title: "Community Resources",
    description:
      "Connect your firm's community involvement with a broader local conversation.",
  },
  {
    icon: Users,
    title: "Attorney Participation",
    description:
      "Introduce the people, values and experience behind your firm's name.",
  },
];

const benefits = [
  {
    icon: Building2,
    title: "Your Professional Presence",
    description:
      "Present your firm through a dedicated public profile with your practice areas, contact information and professional identity.",
  },
  {
    icon: MessageSquare,
    title: "Your Firm's Personality",
    description:
      "Share your philosophy, communication style, client experience and approach through reviewed firm-authored content.",
  },
  {
    icon: Mic,
    title: "Your Voice in Legal Media",
    description:
      "Submit article ideas, attorney interviews, educational contributions and community features for editorial review.",
  },
  {
    icon: BarChart3,
    title: "Your Growth Opportunities",
    description:
      "Eligible memberships provide enhanced attorney profiles, consultation tools and engagement analytics.",
  },
];

const mediaOpportunities = [
  "Attorney Insights",
  "Meet the Attorney",
  "Ask an Attorney",
  "Borderland Legal Brief",
  "Community Spotlight",
  "Video & Interviews",
];

const plans = [
  {
    title: "Free",
    icon: Building2,
    subtitle: "Establish your presence.",
    features: [
      "Complimentary firm listing",
      "Core professional information",
      "One practice area",
      "Editorial participation opportunities",
    ],
    action: "Create Free Profile",
    href: "/signup?plan=free",
    premium: false,
  },
  {
    title: "Expert",
    icon: BarChart3,
    subtitle: "Build a stronger professional presence.",
    features: [
      "Enhanced firm profile",
      "Three practice areas",
      "Up to five attorney profiles",
      "Eligible consultation and analytics tools",
    ],
    action: "Explore Expert",
    href: "/pricing",
    premium: false,
  },
  {
    title: "Category Featured",
    icon: Award,
    subtitle: "Expand your premium visibility.",
    features: [
      "Rotating homepage showcase",
      "Premium category visibility",
      "Six practice areas",
      "Up to ten attorney profiles",
    ],
    action: "Discuss Availability",
    href: "#business-inquiry",
    premium: true,
  },
  {
    title: "Category Exclusive",
    icon: Crown,
    subtitle: "Secure distinctive category placement.",
    features: [
      "Prominent homepage showcase",
      "Exclusive paid category placement",
      "Nine practice areas",
      "Up to twenty attorney profiles",
    ],
    action: "Discuss Availability",
    href: "#business-inquiry",
    premium: true,
  },
];

const goldButton =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-[#D4A62A] px-6 py-4 text-sm font-bold text-[#071D2F] transition hover:bg-[#E7C362]";

const outlineButton =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-white/30 px-6 py-4 text-sm font-semibold text-white transition hover:bg-white/10";

export default function ForLawFirms() {
  useSeo({
    title: "For El Paso Law Firms | EPBL",
    description: "Build your firm presence through professional profiles, legal media participation, community engagement, consultation tools and premium membership opportunities in El Paso.",
    path: "/for-law-firms/",
  });

  return (
    <main className="min-h-screen bg-white text-[#0F2A43]">

      <header className="border-b border-white/10 bg-[#071D2F] text-white">
        <nav
          aria-label="Law firm navigation"
          className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8"
        >
          <Link to="/" className="flex items-center gap-3 font-serif text-lg font-semibold">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#D4A62A] text-[#071D2F]">
              <Scale className="h-5 w-5" aria-hidden="true" />
            </span>
            El Paso&apos;s Best Lawyers
          </Link>

          <div className="flex flex-wrap items-center gap-4 text-sm font-semibold">
            <Link to="/legal-media/" className="hover:text-amber-300">
              Legal Media
            </Link>
            <Link to="/pricing" className="hover:text-amber-300">
              Memberships
            </Link>
            <Link to="/login" className="rounded-lg border border-amber-300/50 px-4 py-2 text-amber-300">
              Firm Login
            </Link>
          </div>
        </nav>
      </header>

      <section className="relative overflow-hidden bg-gradient-to-br from-[#071D2F] via-[#0F2A43] to-[#176B78] px-6 py-16 text-white sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">

          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300">
              Built for El Paso Law Firms
            </p>

            <h1 className="mt-6 font-serif text-5xl font-semibold leading-tight sm:text-6xl xl:text-7xl">
              More Than a Listing.
              <span className="mt-4 block text-3xl leading-tight text-[#F3D68C] sm:text-4xl">
                Your Firm. Your Expertise. Your Story.
              </span>
            </h1>

            <p className="mt-7 max-w-2xl text-lg leading-8 text-slate-200">
              Become part of the legal platform bringing El Pasoans,
              attorneys, law firms and community organizations together.
              Showcase your practice, share your knowledge and help people
              understand the professionals behind the legal services they need.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <Link to="/signup?plan=free" className={goldButton}>
                Create Your Free Profile
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>

              <a href="#memberships" className={outlineButton}>
                Explore Memberships
              </a>
            </div>

            <p className="mt-6 text-sm text-slate-300">
              Questions?
              {" "}
              <a href="tel:+19152659680" className="font-semibold text-amber-300">
                (915) 265-9680
              </a>
              {" | "}
              <a href="#business-inquiry" className="font-semibold text-amber-300">
                Let's Talk
              </a>
            </p>
          </div>

          <div className="rounded-3xl border border-white/20 bg-white/5 p-6 sm:p-8">
            <p className="text-xs font-bold uppercase tracking-widest text-amber-300">
              A Different Kind of Legal Platform
            </p>

            <h2 className="mt-4 font-serif text-3xl leading-tight">
              People connect with people.
            </h2>

            <p className="mt-4 text-sm leading-7 text-slate-200">
              A firm name is only the beginning. Give El Pasoans an opportunity
              to understand your experience, your values and your approach.
            </p>

            <div className="mt-7 grid gap-4 sm:grid-cols-2">
              {benefits.map(({ icon: Icon, title }) => (
                <div key={title} className="rounded-xl border border-white/10 bg-[#071D2F]/50 p-5">
                  <Icon className="h-7 w-7 text-[#F3D68C]" aria-hidden="true" />
                  <p className="mt-3 text-sm font-semibold leading-6">
                    {title}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-amber-200 bg-[#FFF8E9] px-6 py-10 text-center">
        <p className="font-serif text-2xl font-semibold sm:text-4xl">
          Connecting People. Strengthening Community.
        </p>
        <p className="mx-auto mt-3 max-w-3xl text-sm leading-7 text-slate-600">
          Built around the legal information, education and professional
          resources that matter to El Pasoans.
        </p>
      </section>

      <section id="for-law-firms" className="bg-white px-6 py-20 sm:py-24">
        <div className="mx-auto max-w-7xl">
          <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
            A Platform with a Purpose
          </p>

          <h2 className="mt-4 max-w-4xl font-serif text-4xl font-semibold sm:text-5xl">
            Five ways we bring our legal community together.
          </h2>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {pillars.map(({ icon: Icon, title, description }) => (
              <article key={title} className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
                <Icon className="h-8 w-8 text-teal-700" aria-hidden="true" />

                <h3 className="mt-5 font-serif text-xl font-semibold">
                  {title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-slate-600">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#F4F7F8] px-6 py-20">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.85fr_1.15fr]">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
              Professional Membership Value
            </p>

            <h2 className="mt-4 font-serif text-4xl font-semibold sm:text-5xl">
              Give your firm more ways to connect.
            </h2>

            <p className="mt-6 text-lg leading-8 text-slate-600">
              Your website remains your firm's home. EPBL adds another
              local discovery channel designed around El Paso's legal
              needs and professional community.
            </p>

            <p className="mt-5 leading-7 text-slate-600">
              Build visibility through useful information, a professional
              presence and meaningful participation rather than relying
              on a single listing alone.
            </p>

            <Link to="/pricing" className="mt-7 inline-flex items-center gap-2 font-bold text-teal-800">
              Compare membership options
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {benefits.map(({ icon: Icon, title, description }) => (
              <article key={title} className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0F2A43] text-amber-300">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </div>

                <h3 className="mt-5 font-serif text-xl font-semibold">
                  {title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-slate-600">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#071D2F] px-6 py-20 text-white sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <Mic className="h-12 w-12 text-amber-300" aria-hidden="true" />

            <p className="mt-6 text-xs font-bold uppercase tracking-widest text-amber-300">
              EPBL Legal Media
            </p>

            <h2 className="mt-4 font-serif text-4xl font-semibold sm:text-5xl">
              Your expertise deserves a conversation.
            </h2>

            <p className="mt-6 text-lg leading-8 text-slate-200">
              Share what you know. Introduce your attorneys.
              Discuss important legal topics. Help El Pasoans
              better understand the legal world around them.
            </p>

            <p className="mt-4 leading-7 text-slate-300">
              Participating firms can propose educational contributions,
              interviews and community stories through the Media &amp;
              Community dashboard.
            </p>

            <Link to="/legal-media/" className={`${goldButton} mt-8`}>
              Explore EPBL Legal Media
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {mediaOpportunities.map((title) => (
              <article key={title} className="rounded-xl border border-white/15 bg-white/5 p-6">
                <Newspaper className="h-6 w-6 text-amber-300" aria-hidden="true" />
                <h3 className="mt-4 font-serif text-xl font-semibold">
                  {title}
                </h3>
              </article>
            ))}

            <p className="text-xs leading-6 text-slate-400 sm:col-span-2">
              Editorial opportunities are subject to review, scheduling,
              suitability and contributor permissions. Membership does not
              guarantee publication or favorable coverage.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-white px-6 py-20">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-2">
          <div>
            <Globe2 className="h-10 w-10 text-teal-700" aria-hidden="true" />

            <h2 className="mt-5 font-serif text-4xl font-semibold">
              Built for local discovery.
            </h2>

            <p className="mt-5 leading-8 text-slate-600">
              Dedicated practice-area pages, professional profiles,
              legal education and structured website information support
              discovery through search and other online channels.
            </p>

            <p className="mt-4 text-sm leading-7 text-slate-600">
              Search engine rankings, traffic, inquiries and AI-generated
              recommendations are not guaranteed.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-[#F7F9FA] p-8">
            <HeartHandshake className="h-10 w-10 text-teal-700" aria-hidden="true" />

            <h2 className="mt-5 font-serif text-3xl font-semibold">
              Invest in your community presence.
            </h2>

            <p className="mt-5 leading-7 text-slate-600">
              Highlight your firm's community involvement, propose
              educational opportunities and help connect El Pasoans
              with useful local resources.
            </p>

            <Link to="/community-legal-resources/" className="mt-6 inline-flex items-center gap-2 font-bold text-teal-800">
              Explore Community Resources
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section id="memberships" className="scroll-mt-6 bg-[#F4F7F8] px-6 py-20 sm:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
              Choose Your Level of Participation
            </p>

            <h2 className="mt-4 font-serif text-4xl font-semibold sm:text-5xl">
              Start free. Grow with us.
            </h2>

            <p className="mt-5 leading-7 text-slate-600">
              From establishing a professional presence to securing
              premium category visibility, choose the membership
              that supports your firm's objectives.
            </p>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {plans.map(({ icon: Icon, title, subtitle, features, action, href, premium }) => (
              <article
                key={title}
                className={`flex flex-col rounded-2xl border p-7 shadow-sm ${
                  premium
                    ? "border-[#D4A62A]/60 bg-[#0F2A43] text-white"
                    : "border-slate-200 bg-white text-[#0F2A43]"
                }`}
              >
                <Icon
                  className={`h-9 w-9 ${
                    premium ? "text-amber-300" : "text-teal-700"
                  }`}
                  aria-hidden="true"
                />

                <h3 className="mt-6 font-serif text-2xl font-semibold">
                  {title}
                </h3>

                <p className={`mt-3 text-sm leading-6 ${
                  premium ? "text-slate-300" : "text-slate-600"
                }`}>
                  {subtitle}
                </p>

                <ul className="my-7 space-y-4">
                  {features.map((feature) => (
                    <li key={feature} className="flex items-start gap-3 text-sm leading-6">
                      <CheckCircle2
                        className={`mt-1 h-4 w-4 shrink-0 ${
                          premium ? "text-amber-300" : "text-teal-700"
                        }`}
                        aria-hidden="true"
                      />
                      {feature}
                    </li>
                  ))}
                </ul>

                {href.startsWith("#") ? (
                  <a href={href} className={`${goldButton} mt-auto`}>
                    {action}
                  </a>
                ) : (
                  <Link
                    to={href}
                    className="mt-auto rounded-lg border border-[#0F2A43] px-4 py-3 text-center text-sm font-bold transition hover:bg-slate-100"
                  >
                    {action}
                  </Link>
                )}
              </article>
            ))}
          </div>

          <div className="mt-8 text-center">
            <Link to="/pricing" className="inline-flex items-center gap-2 font-bold text-teal-800">
              View Current Pricing and Full Membership Details
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>

            <p className="mx-auto mt-5 max-w-4xl text-xs leading-6 text-slate-500">
              Premium memberships are subject to inventory availability,
              eligibility review and applicable terms. Paid placements
              are promotional opportunities, not professional rankings.
              Editorial participation is separately reviewed.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-white px-6 py-16">
        <div className="mx-auto max-w-6xl rounded-3xl bg-[#176B78] p-8 text-white sm:p-12">
          <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-amber-200">
                Join the Conversation
              </p>

              <h2 className="mt-4 font-serif text-4xl font-semibold">
                Let's build something meaningful for El Paso.
              </h2>

              <p className="mt-5 max-w-2xl leading-7 text-white/85">
                Whether you are a solo attorney, boutique practice
                or established law firm, we invite you to become
                part of our legal community.
              </p>
            </div>

            <a href="tel:+19152659680" className={goldButton}>
              <Phone className="h-5 w-5" aria-hidden="true" />
              (915) 265-9680
            </a>
          </div>
        </div>
      </section>

      <BusinessLeadForm />

      <footer className="bg-[#071D2F] px-6 py-12 text-center text-white">
        <Scale className="mx-auto h-8 w-8 text-amber-300" aria-hidden="true" />

        <p className="mt-5 font-serif text-2xl font-semibold">
          El Paso&apos;s Best Lawyers
        </p>

        <p className="mt-3 text-sm text-slate-300">
          Connecting People. Strengthening Community.
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-5 text-sm text-amber-300">
          <Link to="/">Homepage</Link>
          <Link to="/pricing">Memberships</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <a href="tel:+19152659680">(915) 265-9680</a>
        </div>

        <p className="mx-auto mt-8 max-w-4xl text-xs leading-6 text-slate-400">
          El Paso&apos;s Best Lawyers is an independent legal information,
          professional discovery and advertising platform, not a law firm.
          Participation, publication and paid placement do not constitute
          an endorsement or ranking of legal ability and do not guarantee
          clients, leads, rankings, legal services or case outcomes.
          Legal information is not individualized legal advice.
        </p>
      </footer>

    </main>
  );
}