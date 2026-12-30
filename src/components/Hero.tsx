import { ArrowRight, MapPin, Scale, Search, ShieldCheck, Phone, Users, Menu, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import heroImage from "../assets/hero-franklin-star.webp";
import { directorySuggestions } from "../data/directorySearch";

interface HeroProps {
  onSearch: (query: string) => void;
  searchValue?: string;
  onSearchValueChange?: (value: string) => void;
}

const highlights = [
  { icon: Users, title: "Attorney Discovery", detail: "Find the right professional fit" },
  { icon: ShieldCheck, title: "Legal Education", detail: "Understand your rights" },
  { icon: Phone, title: "Attorney Participation", detail: "Connect with local legal professionals" },
  { icon: MapPin, title: "Community Resources", detail: "Discover local support" },
];

export default function Hero({ onSearch, searchValue, onSearchValueChange }: HeroProps) {
  const [localSearchQuery, setLocalSearchQuery] = useState("");
  const searchQuery = searchValue ?? localSearchQuery;
  const setSearchQuery = onSearchValueChange ?? setLocalSearchQuery;
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const filteredSuggestions = directorySuggestions(searchQuery);

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearch(searchQuery.trim());
    setShowSuggestions(false);
  };

  const chooseSuggestion = (area: string) => {
    setSearchQuery(area);
    onSearch(area);
    setShowSuggestions(false);
  };

  return (
    <section className="relative isolate overflow-hidden bg-[#071b30] text-white">
      <img
        data-epbl-hero="true"
        aria-hidden="true"
        alt=""
        src={heroImage}
        loading="eager"
        fetchPriority="high"
        decoding="async"
        className="absolute inset-0 -z-20 h-full w-full object-cover"
        style={{ objectPosition: "center 46%" }}
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-b from-[#06172b]/90 via-[#06172b]/50 to-[#06172b]/95" />

      <div className="mx-auto max-w-[1500px] px-4 pb-10 pt-5 sm:px-6 sm:pb-14 lg:px-8">
        <header className="flex items-center justify-between gap-5">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="flex min-w-0 items-center gap-3 text-left"
          >
            <img src="/logo-header-168.webp" alt="El Paso's Best Lawyers emblem" width={56} height={56} loading="eager" className="h-12 w-12 shrink-0 rounded-full object-contain sm:h-14 sm:w-14" />
            <span className="min-w-0">
              <span className="block font-serif text-lg font-black leading-tight sm:text-[26px]">El Paso&apos;s Best Lawyers</span>
              <span className="block text-xs text-white/85 sm:text-sm">Connecting People. Strengthening Community.</span>
            </span>
          </button>

          <nav aria-label="Main navigation" className="hidden shrink-0 items-center gap-4 whitespace-nowrap text-sm font-semibold xl:flex 2xl:gap-5">
            <button type="button" onClick={() => scrollToSection("search")} className="hover:text-[#F5C147]">Find Lawyers</button>
            <button type="button" onClick={() => scrollToSection("categories")} className="hover:text-[#F5C147]">Practice Areas</button>
            <Link to="/guides" className="hover:text-[#F5C147]">Legal Education</Link>
            <Link to="/legal-media" className="hover:text-[#F5C147]">Legal Media</Link>
            <Link to="/community-legal-resources" className="hover:text-[#F5C147]">Community</Link>
            <Link to="/for-law-firms" className="rounded-lg border border-[#D4A62A]/70 px-4 py-2 text-[#F6CB66] transition hover:bg-white/10">For Law Firms</Link>
            <Link to="/login" className="hover:text-[#F5C147]">Login</Link>
          </nav>
          <button type="button" aria-label={mobileMenuOpen ? "Close menu" : "Open menu"} aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen((open) => !open)} className="rounded-lg border border-white/30 p-2 xl:hidden">
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </header>

        {mobileMenuOpen && (
          <nav aria-label="Mobile navigation" className="mt-4 flex flex-col gap-1 rounded-xl border border-white/20 bg-[#071b30]/95 p-3 text-sm font-semibold xl:hidden">
            <button type="button" onClick={() => scrollToSection("search")} className="rounded-lg px-3 py-3 text-left hover:bg-white/10">Find Lawyers</button>
            <button type="button" onClick={() => scrollToSection("categories")} className="rounded-lg px-3 py-3 text-left hover:bg-white/10">Practice Areas</button>
            <Link to="/guides" className="rounded-lg px-3 py-3 hover:bg-white/10">Legal Education</Link>
            <Link to="/legal-media" className="rounded-lg px-3 py-3 hover:bg-white/10">Legal Media</Link>
            <Link to="/community-legal-resources" className="rounded-lg px-3 py-3 hover:bg-white/10">Community</Link>
            <Link to="/for-law-firms" className="rounded-lg px-3 py-3 text-[#F6CB66] hover:bg-white/10">For Law Firms</Link>
            <Link to="/login" className="rounded-lg px-3 py-3 hover:bg-white/10">Login</Link>
          </nav>
        )}

        <div className="mx-auto max-w-[1050px] pb-10 pt-20 text-center sm:pt-24 lg:pb-12 lg:pt-28">
          <p className="mb-5 text-xs font-bold uppercase tracking-[0.28em] text-[#F6CB66] sm:text-sm">Built for El Paso. Built for You.</p>
          <h1 className="mx-auto max-w-[1200px] font-serif text-[clamp(2rem,4.6vw,4.25rem)] font-black leading-[1.12] tracking-[-0.025em] drop-shadow-[0_3px_18px_rgba(0,0,0,0.4)]">
            Find the Right Lawyer for Your Legal Needs in{" "}
            <span className="whitespace-nowrap">El Paso</span>
          </h1>
          <p className="mx-auto mt-6 max-w-[710px] text-sm leading-7 text-white/95 sm:text-lg">
            Discover local attorneys, understand your rights, explore legal education and connect with the resources that empower El Pasoans.
          </p>
        </div>

        <div className="mb-10 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => scrollToSection("categories")}
            className="inline-flex items-center gap-3 rounded-lg bg-gradient-to-r from-[#D4A62A] to-[#F6CB66] px-9 py-4 text-base font-bold text-[#071D2F] shadow-xl transition hover:brightness-110 focus-visible:ring-2 focus-visible:ring-white"
          >
            Explore <ArrowRight className="h-5 w-5" />
          </button>
          <a
            href="#lead-form"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#F6CB66] bg-[#071b30]/70 px-6 py-4 text-center text-base font-bold text-[#F6CB66] transition hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white"
          >
            Request Legal Assistance <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </a>
        </div>

        <form onSubmit={handleSubmit} role="search" className="relative z-30 mx-auto max-w-[1150px]">
          <div className="grid rounded-xl bg-white shadow-[0_14px_45px_rgba(0,0,0,0.3)] md:grid-cols-[minmax(0,1fr)_175px_195px]">
            <div className="relative min-w-0">
              <Search className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#102A43]" />
              <input
                type="search"
                aria-label="Search lawyers, firms, or practice areas"
                value={searchQuery}
                placeholder="Search by lawyer, firm, or practice area..."
                className="h-16 w-full rounded-t-xl bg-white pl-13 pr-4 text-[15px] font-medium text-[#071D2F] outline-none placeholder:text-slate-500 focus:ring-2 focus:ring-inset focus:ring-[#D4A62A] md:rounded-l-xl md:rounded-tr-none"
                style={{ paddingLeft: "3.4rem" }}
                onChange={(event) => { setSearchQuery(event.target.value); setShowSuggestions(true); }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => window.setTimeout(() => setShowSuggestions(false), 150)}
              />
              {showSuggestions && filteredSuggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white py-2 text-left shadow-xl">
                  {filteredSuggestions.map((area) => (
                    <button key={area} type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => chooseSuggestion(area)} className="flex w-full items-center gap-3 px-4 py-3 text-left text-[#071D2F] hover:bg-slate-100">
                      <Scale className="h-4 w-4 text-[#C99A2E]" />{area}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="flex h-14 items-center justify-center gap-3 border-t border-slate-200 px-4 text-[#071D2F] md:h-16 md:justify-start md:border-l md:border-t-0">
              <MapPin className="h-5 w-5" /><span className="font-semibold">El Paso, TX</span>
            </div>
            <button type="submit" className="inline-flex h-16 items-center justify-center gap-3 rounded-b-xl bg-gradient-to-r from-[#E6AE2E] to-[#F8CA54] px-5 font-black text-[#071D2F] transition hover:brightness-105 md:rounded-b-none md:rounded-r-xl">
              Search Lawyers <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </form>

        <div className="mx-auto mt-8 grid max-w-[1150px] grid-cols-2 gap-3 lg:grid-cols-4">
          {highlights.map(({ icon: Icon, title, detail }) => (
            <div key={title} className="flex min-h-[92px] items-center gap-3 rounded-xl border border-white/20 bg-[#071b30]/75 px-4 py-4 shadow-lg backdrop-blur-sm sm:gap-4 sm:px-5">
              <Icon className="h-7 w-7 shrink-0 text-[#F5BF3B] sm:h-8 sm:w-8" />
              <div className="min-w-0">
                <p className="text-sm font-bold sm:text-base">{title}</p>
                <p className="mt-1 text-xs leading-5 text-white/80">{detail}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
