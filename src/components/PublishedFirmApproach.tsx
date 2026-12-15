import {
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  HeartHandshake,
  MessageCircle,
  Users,
  Scale,
  ClipboardList,
  Heart,
} from "lucide-react";

import {
  supabase,
  isSupabaseConfigured,
} from "@/lib/supabase";

const sections = [
  {
    key: "philosophy",
    title: "Our Philosophy",
    icon: HeartHandshake,
  },
  {
    key: "communication",
    title: "Communication & Accessibility",
    icon: MessageCircle,
  },
  {
    key: "client_experience",
    title: "The Client Experience",
    icon: Users,
  },
  {
    key: "legal_approach",
    title: "Our Legal Approach",
    icon: Scale,
  },
  {
    key: "first_consultation",
    title: "Your First Consultation",
    icon: ClipboardList,
  },
  {
    key: "community_commitment",
    title: "Our Commitment to El Paso",
    icon: Heart,
  },
] as const;

type FieldKey = typeof sections[number]["key"];

type PublishedApproach = Record<FieldKey, string | null> & {
  firm_id: string;
  published_at: string;
};

const selectFields =
  "firm_id,philosophy,communication,client_experience,legal_approach,first_consultation,community_commitment,published_at";

export default function PublishedFirmApproach({
  firmId,
  children,
}: {
  firmId: string;
  children: ReactNode;
}) {
  const [content, setContent] =
    useState<PublishedApproach | null>(null);

  useEffect(() => {
    let active = true;

    setContent(null);

    async function load() {
      if (
        !firmId ||
        !supabase ||
        !isSupabaseConfigured
      ) return;

      try {
        const { data, error } = await supabase
          .from("published_firm_approaches")
          .select(selectFields)
          .eq("firm_id", firmId)
          .maybeSingle();

        if (!active) return;

        if (
          error ||
          !data ||
          String(data.firm_id) !== firmId
        ) {
          setContent(null);
          return;
        }

        setContent(data as PublishedApproach);
      } catch {
        if (active) setContent(null);
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [firmId]);

  if (
    !content ||
    content.firm_id !== firmId
  ) {
    return <>{children}</>;
  }

  const populated = sections.filter(
    ({ key }) =>
      typeof content[key] === "string" &&
      Boolean(content[key]?.trim())
  );

  if (populated.length === 0) {
    return <>{children}</>;
  }

  return (
    <section
      id="their-approach"
      aria-labelledby="their-approach-heading"
      className="scroll-mt-24 overflow-hidden rounded-3xl border border-slate-200 bg-[#F5F7FA]"
    >
      <div className="relative overflow-hidden bg-gradient-to-br from-[#071D2F] via-[#0F2A43] to-[#176B78] px-7 py-10 text-white sm:px-10 sm:py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full border border-white/10"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-12 h-72 w-72 rounded-full border border-white/10"
        />

        <div className="relative">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#F3D68C]">
            The People Behind the Practice
          </p>

          <h2
            id="their-approach-heading"
            className="mt-4 font-serif text-4xl font-semibold sm:text-5xl"
          >
            Their Approach
          </h2>

          <div className="mt-5 h-1 w-14 rounded-full bg-[#D4A62A]" />

          <p className="mt-5 max-w-3xl text-base leading-7 text-slate-200">
            Get to know the firm's philosophy, values and
            approach to serving its clients and the
            El Paso community, in its own words.
          </p>

          <p className="mt-5 inline-flex rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-medium text-white">
            In the Firm's Own Words
          </p>
        </div>
      </div>

      <div className="p-6 sm:p-9">
        <div className="grid gap-5 md:grid-cols-2">
          {populated.map(
            ({ key, title, icon: Icon }) => (
              <article
                key={key}
                className={`rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7 ${
                  key === "philosophy" ||
                  populated.length === 1
                    ? "md:col-span-2"
                    : ""
                }`}
              >
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
                  <Icon
                    className="h-6 w-6"
                    aria-hidden="true"
                  />
                </div>

                <h3 className="font-serif text-2xl font-semibold text-[#0F2A43]">
                  {title}
                </h3>

                <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-8 text-slate-700 sm:text-base">
                  {content[key]}
                </p>
              </article>
            )
          )}
        </div>

        <div className="mt-7 border-t border-slate-200 pt-5">
          <p className="text-xs leading-6 text-slate-500">
            This information was provided by the law firm
            and reviewed for publication by El Paso's Best
            Lawyers. It does not constitute an endorsement,
            independent verification of every statement,
            professional ranking or guarantee of legal outcomes.
            Confirm service details directly with the firm.
          </p>
        </div>
      </div>
    </section>
  );
}