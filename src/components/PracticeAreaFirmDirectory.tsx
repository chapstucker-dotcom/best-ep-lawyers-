import { getFirmCardLogo } from "@/lib/firmCardLogo";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Award,
  Crown,
  Globe2,
  Loader2,
  MapPin,
  Mail,
  Phone,
  Scale,
  Sparkles,
  Star,
} from "lucide-react";
import { Link } from "react-router-dom";

import type { Firm } from "../data/types";
import type { PracticeAreaPageData } from "../data/practiceAreaPages";
import { getAllFirms } from "../services/firmService";
import { supabase } from "@/lib/supabase";
import seoFirmSnapshot from "../data/seoFirmSnapshot.json";
import { piFirmPublishedPracticeAreas } from "../data/piFirmPublishedPracticeAreas";
import { trackEvent } from "@/services/analyticsService";
import { getLocalExclusiveShowcase, isLocalExclusiveShowcaseId } from "../data/exclusiveShowcases";
import { getCommercialProductByPlanId } from "../data/commercialModel";
import {
  getMarketByName,
  getMarketForPracticeArea,
  getPracticeAreaByValue,
  resolvePracticeAreaPage,
} from "../data/platformModel";

type Props = {
  page: PracticeAreaPageData;
  locale?: "en" | "es";
};

type PaidPlacement = {
  firm_id: string;
  legal_market: string;
  plan_key: "category-featured" | "category-exclusive";
};

type PublicFirm = Firm & {
  paidPlacement?: PaidPlacement;
  category?: string;
  categories?: string[];
  specialties?: string[];
  description?: string;
  bio?: string;
  phone?: string;
  email?: string;
  website?: string;
  address?: string;
  city?: string;
  state?: string;
  zip?: string;
  zip_code?: string;
  plan?: string;
  plan_key?: string;
  is_featured?: boolean;
  featured?: boolean;
  exclusive?: boolean;
  is_verified?: boolean;
  verified?: boolean;
};

function normalize(value: unknown): string {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function getFirmMarketValues(firm: PublicFirm): string[] {
  return [
    firm.category,
    ...(firm.categories ?? []),
  ].filter((value): value is string => Boolean(value));
}

function getFirmSpecialtyValues(firm: PublicFirm): string[] {
  return (firm.specialties ?? []).filter(
    (value): value is string => Boolean(value)
  );
}

function getConsumerSpecialtyLabel(
  firm: PublicFirm,
  page: PracticeAreaPageData
): string | null {
  const resolution = resolvePracticeAreaPage(
    page.path,
    page.shortTitle
  );

  const specialties = getFirmSpecialtyValues(firm);

  if (resolution.practiceArea) {
    const matchingSpecialty = specialties.find(
      (value) =>
        getPracticeAreaByValue(value)?.slug ===
        resolution.practiceArea?.slug
    );

    if (matchingSpecialty) {
      return matchingSpecialty;
    }
  }

  if (resolution.market) {
    const matchingSpecialty = specialties.find(
      (value) =>
        valueMatchesMarket(value, resolution.market!.key)
    );

    if (matchingSpecialty) {
      return matchingSpecialty;
    }

    const matchingCategory = getFirmMarketValues(firm).find(
      (value) =>
        valueMatchesMarket(value, resolution.market!.key)
    );

    if (matchingCategory) {
      return matchingCategory;
    }

    return null;
  }

  return null;
}
function valueMatchesMarket(
  value: string,
  targetMarketKey: string
): boolean {
  const market =
    getMarketByName(value) ??
    getMarketForPracticeArea(value);

  return market?.key === targetMarketKey;
}

function getCommercialProductForFirm(firm: PublicFirm) {
  return getCommercialProductByPlanId(
    firm.plan_key ??
      firm.plan ??
      "free"
  );
}

function getPlanKey(
  firm: PublicFirm
): string {
  return getCommercialProductForFirm(firm).key;
}

function getPlanRank(
  firm: PublicFirm
): number {
  const product = getCommercialProductForFirm(firm);

  if (product.key === "market_exclusive") return 4;
  if (product.key === "premier") return 3;
  if (product.key === "featured") return 3;
  if (product.key === "expert") return 2;

  return 0;
}

function getPlanLabel(
  firm: PublicFirm
): string | null {
  const product = getCommercialProductForFirm(firm);

  if (product.key === "market_exclusive") {
    return "Gold";
  }

  if (product.key === "premier") {
    return "Premier";
  }

  if (product.key === "featured") {
    return "Silver";
  }

  if (product.key === "expert") {
    return "Expert";
  }

  return null;
}

function externalUrl(
  value: string
): string {
  return /^https?:\/\//i.test(value)
    ? value
    : `https://${value}`;
}

function matchesPracticeArea(
  firm: PublicFirm,
  page: PracticeAreaPageData
): boolean {
  const resolution = resolvePracticeAreaPage(
    page.path,
    page.shortTitle
  );

  const targetPracticeArea = resolution.practiceArea;
  const targetMarket = resolution.market;

  if (!targetPracticeArea && !targetMarket) {
    return false;
  }

  const specialties = getFirmSpecialtyValues(firm);
  const marketValues = getFirmMarketValues(firm);

  if (targetPracticeArea) {
    const specialtyMatch = specialties.some((value) => {
      const practiceArea = getPracticeAreaByValue(value);

      return practiceArea?.slug === targetPracticeArea.slug;
    });

    if (specialtyMatch) {
      return true;
    }

    if (targetMarket) {
      return marketValues.some((value) =>
        valueMatchesMarket(value, targetMarket.key)
      );
    }

    return false;
  }

  if (!targetMarket) {
    return false;
  }

  return [...marketValues, ...specialties].some((value) =>
    valueMatchesMarket(value, targetMarket.key)
  );
}

function isExclusiveForPracticeArea(
  firm: PublicFirm,
  page: PracticeAreaPageData
): boolean {
  if (getCommercialProductForFirm(firm).key !== "market_exclusive") {
    return false;
  }

  if (firm.paidPlacement) {
    const resolution = resolvePracticeAreaPage(
      page.path,
      page.shortTitle
    );

    return (
      firm.paidPlacement.plan_key === "category-exclusive" &&
      firm.paidPlacement.legal_market === resolution.market?.key
    );
  }

  const showcase = getLocalExclusiveShowcase(String(firm.id ?? ""));
  const exclusivePracticeArea = showcase?.exclusivePracticeArea?.trim();

  if (!exclusivePracticeArea) {
    return false;
  }

  const pageResolution = resolvePracticeAreaPage(
    page.path,
    page.shortTitle
  );

  return (
    pageResolution.practiceArea?.slug === exclusivePracticeArea
  );
}
function getDailyRotationKey(): number {
  const now = new Date();
  return Math.floor(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate()
    ) / 86400000
  );
}

function rotateFirmsDaily(
  firms: PublicFirm[]
): PublicFirm[] {
  if (firms.length <= 1) return firms;

  const offset =
    getDailyRotationKey() % firms.length;

  return [
    ...firms.slice(offset),
    ...firms.slice(0, offset),
  ];
}


const GOLD_PROMOTIONAL_FIRM_IDS = new Set([
  "bill-d-hicks",
  "cesar-ornelas-injury-law",
  "labinoti-law-firm",
  "lozano-meza-law-firm",
  "scherr-legate-pllc",
  "carter-law-firm",
]);

const SILVER_PROMOTIONAL_FIRM_IDS = new Set([
  "julie-aaron-law",
  "amy-a-moore-law-office",
  "villar-garcia-immigration-attorneys",
  "jm-munoz-law-firm",
  "tawney-acosta-chaparro",
  "laine-law-firm",
  "david-saucedo",
]);

function getPracticeAreaCardPresentation(
  firmId: string,
  market: string | undefined,
  placements: PaidPlacement[] | null
): "gold" | "silver" | undefined {

  if (!market || placements === null) {
    return undefined;
  }

  const purchased = placements.find(
    placement => placement.firm_id === firmId
  );

  if (purchased) {
    if (purchased.legal_market !== market) {
      return undefined;
    }

    return purchased.plan_key === "category-exclusive"
      ? "gold"
      : purchased.plan_key === "category-featured"
        ? "silver"
        : undefined;
  }

  const marketExclusive = placements.some(
    placement =>
      placement.legal_market === market &&
      placement.plan_key === "category-exclusive"
  );

  if (marketExclusive) {
    return undefined;
  }

  if (GOLD_PROMOTIONAL_FIRM_IDS.has(firmId)) {
    return "gold";
  }

  if (SILVER_PROMOTIONAL_FIRM_IDS.has(firmId)) {
    return "silver";
  }

  return undefined;
}

export default function PracticeAreaFirmDirectory({
  page,
  locale = "en",
}: Props) {
  const t = (english: string, spanish: string) => locale === "es" ? spanish : english;

  const impressionKeysRef = useRef<Set<string>>(new Set());

  const pageResolution = useMemo(
    () =>
      resolvePracticeAreaPage(
        page.path,
        page.shortTitle
      ),
    [page.path, page.shortTitle]
  );

  const [firms, setFirms] =
    useState<PublicFirm[]>(seoFirmSnapshot as PublicFirm[]);

  const [loading, setLoading] =
    useState(false);

  const [paidPlacements, setPaidPlacements] =
    useState<PaidPlacement[] | null>(null);

  useEffect(() => {
    let active = true;

    const loadFirms = async () => {
      try {
        const [firmResult, placementResult] =
          await Promise.all([
            getAllFirms(),
            supabase
            ? supabase.rpc("get_public_paid_premium_placements")
            : Promise.resolve({
                data: null,
                error: { message: "Placement verification unavailable" },
              }),
          ]);

        const { data, error } = firmResult;

        if (placementResult.error) {
          if (active) setPaidPlacements(null);
          console.error(
            "Unable to verify paid commercial placements:",
            placementResult.error
          );
        } else if (active) {
          setPaidPlacements(
            (placementResult.data ?? []) as PaidPlacement[]
          );
        }

        if (error) {
          console.error(
            "Failed to load practice-area firms:",
            error
          );
        }

        if (active) {
          setFirms(
            (data ?? []) as PublicFirm[]
          );
        }
      } catch (error) {
        console.error(
          "Failed to load practice-area firms:",
          error
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadFirms();

    return () => {
      active = false;
    };
  }, []);

  const matchingFirms = useMemo(() => {
    const market = pageResolution.market?.key;

    const exclusivePlacement = (paidPlacements ?? []).find(
      (placement) =>
        placement.legal_market === market &&
        placement.plan_key === "category-exclusive"
    );

    const placementsByFirm = new Map(
      (paidPlacements ?? []).map(
        (placement) => [placement.firm_id, placement]
      )
    );

    const matched = firms
      .filter(
        (firm) =>
          firm?.name &&
          matchesPracticeArea(firm, page)
      )
      .map((firm): PublicFirm => {
        const placement = placementsByFirm.get(firm.id);

        if (
          placement &&
          placement.legal_market === market
        ) {
          return {
            ...firm,
            plan: placement.plan_key,
            plan_key: placement.plan_key,
            paidPlacement: placement,
          };
        }

        const product = getCommercialProductForFirm(firm);

        const competingPromotion =
          Boolean(exclusivePlacement) &&
          firm.id !== exclusivePlacement?.firm_id &&
          product.premium;

        const outsidePurchasedMarket =
          Boolean(placement) &&
          placement?.legal_market !== market;

        if (
          competingPromotion ||
          outsidePurchasedMarket ||
          (paidPlacements === null && product.premium)
        ) {
          // Presentation only. Never downgrade the
          // underlying firm or remove its profile.
          return {
            ...firm,
            plan: "free",
            plan_key: "free",
            is_featured: false,
            featured: false,
            is_exclusive: false,
            exclusive: false,
          };
        }

        return firm;
      });

    const alphabetical = (
      a: PublicFirm,
      b: PublicFirm
    ) =>
      String(a.name ?? "").localeCompare(
        String(b.name ?? "")
      );

    const exclusiveFirms = matched
      .filter(
        (firm) => isExclusiveForPracticeArea(firm, page)
      )
      .sort(alphabetical);

    const premierFirms = rotateFirmsDaily(
      matched
        .filter(
          (firm) =>
            getCommercialProductForFirm(firm).key ===
            "premier"
        )
        .sort(alphabetical)
    );

    const featuredFirms = rotateFirmsDaily(
      matched
        .filter(
          (firm) =>
            getCommercialProductForFirm(firm).key ===
            "featured"
        )
        .sort(alphabetical)
    );

    const expertFirms = matched
      .filter(
        (firm) =>
          getCommercialProductForFirm(firm).key ===
          "expert"
      )
      .sort(alphabetical);

    // Exclusive subscribers retain priority only on their assigned specialty.
    // Elsewhere, eligible firms receive an ordinary directory listing.
    const ordinaryExclusiveFirms = matched
      .filter(
        (firm) =>
          getCommercialProductForFirm(firm).key === "market_exclusive" &&
          !isExclusiveForPracticeArea(firm, page)
      )
      .sort(alphabetical);

    const freeFirms = matched
      .filter(
        (firm) =>
          getCommercialProductForFirm(firm).key ===
          "free"
      )
      .sort(alphabetical);

    const paidFeatured = featuredFirms.filter(
      (firm) => Boolean(firm.paidPlacement)
    );

    const promotionalFeatured = featuredFirms.filter(
      (firm) => !firm.paidPlacement
    );

    const premiumDirectoryRank = (firm: PublicFirm): number => {
      const presentation = getPracticeAreaCardPresentation(
        String(firm.id ?? ""),
        market,
        paidPlacements
      );

      if (presentation === "gold") {
        return firm.paidPlacement ? 60 : 50;
      }

      if (presentation === "silver") {
        return firm.paidPlacement ? 40 : 30;
      }

      const product = getCommercialProductForFirm(firm);

      if (product.key === "premier") return 20;
      if (product.key === "expert") return 10;

      return 0;
    };

    const orderedFirms = [
      ...exclusiveFirms,
      ...paidFeatured,
      ...premierFirms,
      ...promotionalFeatured,
      ...expertFirms,
      ...ordinaryExclusiveFirms,
      ...freeFirms,
    ];

    orderedFirms.sort(
      (a, b) => premiumDirectoryRank(b) - premiumDirectoryRank(a)
    );

    return orderedFirms.slice(0, 12);
  }, [firms, page, pageResolution, paidPlacements]);
  useEffect(() => {
    if (loading || matchingFirms.length === 0) {
      return;
    }

    matchingFirms.forEach((firm) => {
      if (isLocalExclusiveShowcaseId(firm.id)) {
        return;
      }

      const impressionKey = [firm.id, page.path, pageResolution.market?.key ?? "", pageResolution.practiceArea?.slug ?? ""].join("|");

      if (impressionKeysRef.current.has(impressionKey)) return;
      impressionKeysRef.current.add(impressionKey);

      void trackEvent(
        firm.id,
        "listing_impression",
        {
          market: pageResolution.market?.key,
          specialty: pageResolution.practiceArea?.slug,
          page: page.path,
        }
      ).then(({ error }) => {
        if (error) {
          console.error(
            "Unable to track listing_impression:",
            error
          );
        }
      });
    });
  }, [
    loading,
    matchingFirms,
    page.path,
    pageResolution.market?.key,
    pageResolution.practiceArea?.slug,
  ]);


  const recordEvent = async (
    firmId: string,
    eventType: "view" | "click_phone" | "click_email" | "click_website"
  ) => {
    if (isLocalExclusiveShowcaseId(firmId)) return;

    const { error } = await trackEvent(
      firmId,
      eventType,
      {
        market: pageResolution.market?.key,
        specialty: pageResolution.practiceArea?.slug,
        page: page.path,
      }
    );

    if (error) {
      console.error(
        `Unable to track ${eventType}:`,
        error
      );
    }
  };



  return (
    <>
      <section
      id={`${normalize(
        page.shortTitle
      ).replace(/\s+/g, "-")}-firms`}
      className="scroll-mt-24 bg-[#07162f] text-white"
    >
      <div className="mx-auto max-w-7xl px-6 py-16">
        <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <p className="font-bold uppercase tracking-widest text-[#d6a928]">
              {t("Local Directory", "Directorio local")}
            </p>

            <h2 className="mt-3 text-3xl font-bold sm:text-4xl">
              {locale === "es" ? "Despachos de abogados en El Paso" : <>El Paso{" "}{page.shortTitle.replace(/\s+Law$/i, "")} Law Firms</>}
            </h2>

            <p className="mt-4 max-w-3xl leading-7 text-slate-300">
              {t("Compare local law firms serving El Paso. Review practice information, contact details and firm websites before deciding which firm may fit your legal needs.", "Compare despachos locales que prestan servicios en El Paso. Revise sus áreas de práctica, datos de contacto y sitios web antes de decidir qué despacho puede ajustarse a sus necesidades.")}
            </p>

            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-400">
              <strong className="font-semibold text-slate-300">
                {t("Advertising disclosure:", "Aviso de publicidad:")}
              </strong>{" "}
              {t("Highlighted firms may include promotional showcases and paid placements. Promotional recognition does not establish paid category exclusivity. Expert identifies an enhanced-profile subscription. These designations are not rankings of legal ability or endorsements. Compare each firm's qualifications and suitability independently.", "Los despachos destacados pueden incluir presentaciones promocionales y espacios pagados. El reconocimiento promocional no establece exclusividad pagada en una categoría. Expert identifica una suscripción con perfil ampliado. Estas designaciones no califican la capacidad profesional ni constituyen recomendaciones. Evalúe de manera independiente la idoneidad y las cualificaciones de cada despacho.")}
            </p>
          </div>

          <Link
            to="/pricing"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#d6a928]/50 px-6 py-3 font-bold text-[#d6a928] transition hover:bg-[#d6a928] hover:text-[#07162f]"
          >
            {t("For Law Firms", "Para despachos")}
            <ArrowRight className="h-5 w-5" />
          </Link>
        </div>

        {loading ? (
          <div className="mt-10 flex min-h-48 items-center justify-center rounded-2xl border border-white/15 bg-white/10">
            <Loader2 className="h-8 w-8 animate-spin text-[#d6a928]" />

            <span className="ml-3 font-semibold">
              {t("Loading local firms...", "Cargando despachos locales...")}
            </span>
          </div>
        ) : matchingFirms.length > 0 ? (
          <div className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {matchingFirms.map(
              (firm, index) => {
                const plan =
                  getPlanKey(firm);

                const isExclusive =
                  isExclusiveForPracticeArea(firm, page);

                // Do not advertise exclusive benefits on other practice areas.
                const ordinaryExclusive =
                  plan === "market_exclusive" && !isExclusive;

                const rank =
                  ordinaryExclusive ? 0 : getPlanRank(firm);

                const tier =
                  ordinaryExclusive ? null : getPlanLabel(firm);
                const piPublishedAreas =
                  page.path === "/el-paso-personal-injury-lawyers"
                    ? piFirmPublishedPracticeAreas[String(firm.id ?? "")]
                    : undefined;

                const verified =
                  Boolean(
                    firm.is_verified ??
                      firm.verified
                  );

                const isPremier =
                  plan === "premier";

                const isFeatured =
                  plan === "featured";

                const isExpert =
                  plan === "expert";

                const rawAddress =
                  String(
                    firm.address ?? ""
                  ).trim();

                const city =
                  String(
                    firm.city ?? ""
                  ).trim();

                const state =
                  String(
                    firm.state ?? ""
                  ).trim();

                const zip =
                  String(
                    firm.zip_code ??
                      firm.zip ??
                      ""
                  ).trim();

                const address =
                  rawAddress &&
                  city &&
                  rawAddress
                    .toLowerCase()
                    .includes(
                      city.toLowerCase()
                    )
                    ? rawAddress
                    : [
                        rawAddress,
                        city,
                        state,
                        zip,
                      ]
                        .filter(Boolean)
                        .join(", ");


const presentation = getPracticeAreaCardPresentation(
                  String(firm.id ?? ""),
                  pageResolution.market?.key,
                  paidPlacements
                );

                const isGoldPresentation =
                  presentation === "gold";

                const isSilverPresentation =
                  presentation === "silver";

                const hasVerifiedMarketPlacement =
                  Boolean(firm.paidPlacement);

                const isPromotionalPresentation =
                  Boolean(presentation) &&
                  !hasVerifiedMarketPlacement;

                const isPremierPresentation =
                  isPremier &&
                  !isGoldPresentation &&
                  !isSilverPresentation;

                const cardClass =
                  isGoldPresentation
                    ? "relative flex h-full flex-col overflow-hidden rounded-2xl border-2 border-[#d6a928] bg-[#0b2348] p-6 text-white shadow-2xl ring-1 ring-[#d6a928]/40"
                    : isSilverPresentation
                    ? "relative flex h-full flex-col overflow-hidden rounded-2xl border-2 border-slate-300 bg-white p-6 text-slate-900 shadow-xl ring-1 ring-slate-300/40"
                    : isPremierPresentation
                    ? "relative flex h-full flex-col overflow-hidden rounded-2xl border-2 border-[#d6a928] bg-white p-6 text-slate-900 shadow-2xl"
                    : isExpert
                    ? "relative flex h-full flex-col rounded-2xl border-2 border-[#d6a928]/55 bg-white p-6 text-slate-900 shadow-xl"
                    : "relative flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-md";

                const headingClass =
                  isGoldPresentation
                    ? "text-white"
                    : "text-[#07162f]";

                const bodyClass =
                  isGoldPresentation
                    ? "text-slate-200"
                    : "text-slate-600";

                const detailClass =
                  isGoldPresentation
                    ? "text-slate-200"
                    : "text-slate-700";

                return (
                  <article
                    key={String(
                      firm.id ??
                        `${firm.name}-${index}`
                    )}
                    className={cardClass}
                  >
                    {isGoldPresentation && (
                      <div className="-mx-6 -mt-6 mb-6 flex items-center justify-center gap-2 bg-[#d6a928] px-4 py-3 text-sm font-extrabold uppercase tracking-wider text-[#07162f]">
                        <Crown className="h-5 w-5 fill-current" aria-label={t("Gold showcase placement", "Presentación destacada dorada")} />
                      </div>
                    )}

                    {isPremierPresentation && (
                      <div className="-mx-6 -mt-6 mb-6 flex items-center justify-center gap-2 bg-[#d6a928] px-4 py-3 text-sm font-extrabold uppercase tracking-wider text-[#07162f]">
                        <Sparkles className="h-4 w-4" />
                        Premier
                      </div>
                    )}

                    {isSilverPresentation && (
                      <div className="-mx-6 -mt-6 mb-6 flex items-center justify-center gap-2 bg-gradient-to-r from-slate-300 via-slate-100 to-slate-300 px-4 py-3 text-sm font-extrabold uppercase tracking-wider text-slate-900">
                        <Award className="h-5 w-5 fill-current" aria-label={t("Silver showcase placement", "Presentación destacada plateada")} />
                      </div>
                    )}

                    <div className="flex items-start justify-between gap-4">
                      <div
                        className={
                          firm.logo_url
                            ? "flex h-16 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/20 bg-white p-2 shadow-sm"
                            : isGoldPresentation
                            ? "flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#d6a928] text-[#07162f]"
                            : isPremierPresentation || isSilverPresentation
                            ? "flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#07162f] text-[#d6a928] ring-2 ring-[#d6a928]/30"
                            : isExpert
                            ? "flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#07162f] text-[#d6a928]"
                            : "flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#07162f] text-[#d6a928]"
                        }
                      >
                        {firm.logo_url ? (
                          <img src={getFirmCardLogo(firm.logo_url)} alt={`${firm.name} logo`} loading="lazy" decoding="async" className="h-full w-full object-contain" />
                        ) : isGoldPresentation ? (
                          <Crown className="h-7 w-7" />
                        ) : isPremierPresentation ||
                          isSilverPresentation ||
                          isExpert ? (
                          <Sparkles className="h-7 w-7" />
                        ) : (
                          <Building2 className="h-7 w-7" />
                        )}
                      </div>

                      <div className="flex flex-wrap justify-end gap-2">
                        {tier &&
                          !isGoldPresentation &&
                          !isPremierPresentation &&
                          !isSilverPresentation && (
                            <span
                              className={
                                isExpert
                                  ? "rounded-full bg-[#d6a928]/20 px-3 py-1 text-xs font-bold text-[#7a5800]"
                                  : "rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700"
                              }
                            >
                              {tier}
                            </span>
                          )}

                        {verified && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                            <BadgeCheck className="h-3.5 w-3.5" />
                            {t("Verified", "Verificado")}
                          </span>
                        )}
                      </div>
                    </div>

                    <h3
                      className={`mt-5 text-2xl font-bold leading-tight ${headingClass}`}
                    >
                      {firm.name}
                    </h3>

                    {getConsumerSpecialtyLabel(firm, page) && (
                      <p className="mx-auto mt-2 line-clamp-2 max-w-full text-center text-[1.05rem] font-semibold leading-snug text-[#b58a1d] sm:text-base">
                        {getConsumerSpecialtyLabel(firm, page)}
                      </p>
                    )}

                    <p
                      className={`mt-4 line-clamp-5 min-h-[7rem] leading-7 ${bodyClass}`}
                    >
                      {firm.description ||
                        firm.bio ||
                        t(`Local law firm listed for ${page.shortTitle.toLowerCase()} searches in El Paso.`, "Despacho local incluido en este directorio de El Paso.")}
                    </p>

                    {piPublishedAreas && (
                      <details
                        className={`mt-4 rounded-xl border p-3 text-sm ${
                          isGoldPresentation
                            ? "border-white/20 bg-white/5 text-slate-100"
                            : "border-slate-200 bg-slate-50 text-slate-800"
                        }`}
                      >
                        <summary className="cursor-pointer font-semibold">
                          {t("Practice areas published by the firm", "Áreas de práctica publicadas por el despacho")}
                        </summary>
                        <ul className="mt-3 flex flex-wrap gap-1.5">
                          {piPublishedAreas.areas.map((area) => (
                            <li
                              key={area}
                              className={`rounded-md border px-2 py-1 text-xs ${
                                isGoldPresentation
                                  ? "border-white/20 bg-white/10"
                                  : "border-slate-200 bg-white"
                              }`}
                            >
                              {area}
                            </li>
                          ))}
                        </ul>
                        <p className={`mt-3 text-xs leading-5 ${
                          isGoldPresentation ? "text-slate-200" : "text-slate-600"
                        }`}>
                          {t("Firm-published examples, not independently verified specialties, rankings, or endorsements.", "Ejemplos publicados por el despacho; no son especialidades verificadas de forma independiente, clasificaciones ni recomendaciones.")}
                        </p>
                        <a
                          href={piPublishedAreas.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`mt-2 inline-block text-xs font-semibold underline ${
                            isGoldPresentation ? "text-amber-300" : "text-blue-900"
                          }`}
                        >
                          {t("Review source on firm website", "Consultar fuente en el sitio del despacho")}
                        </a>
                      </details>
                    )}
                    {rank >= 2 && !isPromotionalPresentation && (
                      <div
                        className={
                          isGoldPresentation
                            ? "mt-5 rounded-xl border border-white/15 bg-white/5 px-4 py-3"
                            : "mt-5 rounded-xl border border-[#d6a928]/20 bg-[#f8f4e8] px-4 py-3"
                        }
                      >
                        <p
                          className={
                            isGoldPresentation
                              ? "text-sm font-bold text-[#d6a928]"
                              : "text-sm font-bold text-[#7a5800]"
                          }
                        >
                          {t("Enhanced Firm Profile", "Perfil ampliado del despacho")}
                        </p>

                        <p
                          className={`mt-1 text-sm leading-6 ${bodyClass}`}
                        >
                          {t("Expanded firm presentation and enhanced visibility for El Pasoans comparing El Paso lawyers.", "Presentación ampliada del despacho y mayor visibilidad para quienes comparan abogados en El Paso.")}
                        </p>
                      </div>
                    )}

                    {isPremierPresentation && (
                      <div className="mt-4 flex items-center gap-2 text-sm font-bold text-[#7a5800]">
                        <Sparkles className="h-4 w-4" />
                        {t("Premier market placement", "Espacio de categoría Premier")}
                      </div>
                    )}

                    {isSilverPresentation && (
                      <div className="mt-4 flex items-center gap-2 text-sm font-bold text-[#7a5800]">
                        <Star className="h-4 w-4 fill-current" />
                        {hasVerifiedMarketPlacement ? t("Premium category placement", "Espacio premium de categoría") : t("Promotional firm showcase", "Presentación promocional del despacho")}
                      </div>
                    )}

                    {isGoldPresentation && (
                      <div className="mt-4 flex items-center gap-2 text-sm font-bold text-[#d6a928]">
                        <Crown className="h-4 w-4" />
                        {hasVerifiedMarketPlacement ? t("Sponsored category placement", "Espacio patrocinado de categoría") : t("Promotional firm showcase", "Presentación promocional del despacho")}
                      </div>
                    )}

                    <div
                      className={`mt-6 space-y-3 text-sm ${detailClass}`}
                    >
                      {firm.phone && (
                        <a
                          href={`tel:${firm.phone}`}
                          onClick={() =>
                            void recordEvent(
                              String(firm.id),
                              "click_phone"
                            )
                          }
                          className="flex items-center gap-3 font-semibold transition hover:text-[#d6a928]"
                        >
                          <Phone className="h-4 w-4 shrink-0 text-[#d6a928]" />
                          {firm.phone}
                        </a>
                      )}

                      {address && (
                        <div className="flex items-start gap-3">
                          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#d6a928]" />

                          <span>
                            {address}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="mt-auto flex flex-wrap gap-3 pt-7">
                      {firm.website && (
                        <a
                          href={externalUrl(
                            firm.website
                          )}
                          onClick={() =>
                            void recordEvent(
                              String(firm.id),
                              "click_website"
                            )
                          }
                          target="_blank"
                          rel="noreferrer"
                          className={
                            isGoldPresentation
                              ? "inline-flex items-center gap-2 rounded-lg bg-[#d6a928] px-4 py-2.5 font-bold text-[#07162f] transition hover:bg-[#e3b53a]"
                              : "inline-flex items-center gap-2 rounded-lg bg-[#07162f] px-4 py-2.5 font-bold text-white transition hover:bg-[#123665]"
                          }
                        >
                          <Globe2 className="h-4 w-4" />
                          {t("Firm Website", "Sitio del despacho")}
                        </a>
                      )}

                      {firm.phone && (
                        <a
                          href={`tel:${firm.phone}`}
                          onClick={() =>
                            void recordEvent(
                              String(firm.id),
                              "click_phone"
                            )
                          }
                          className={
                            isGoldPresentation
                              ? "inline-flex items-center gap-2 rounded-lg border border-white/30 px-4 py-2.5 font-bold text-white transition hover:bg-white hover:text-[#07162f]"
                              : "inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 font-bold text-[#07162f] transition hover:border-[#d6a928]"
                          }
                        >
                          <Phone className="h-4 w-4" />
                          {t("Call", "Llamar")}
                        </a>
                      )}

                      {firm.email && (
                        <a
                          href={`mailto:${firm.email}`}
                          onClick={() =>
                            void recordEvent(
                              String(firm.id),
                              "click_email"
                            )
                          }
                          className={
                            isGoldPresentation
                              ? "inline-flex items-center gap-2 rounded-lg border border-white/30 px-4 py-2.5 font-bold text-white transition hover:bg-white hover:text-[#07162f]"
                              : "inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 font-bold text-[#07162f] transition hover:border-[#d6a928]"
                          }
                        >
                          <Mail className="h-4 w-4" />
                          {t("Email", "Correo")}
                        </a>
                      )}

                      <Link
                        to={`/firm/${firm.id}`}
                        state={{
                          attribution: {
                            market: pageResolution.market?.key,
                            specialty: pageResolution.practiceArea?.slug,
                          },
                        }}
                        className={
                          isGoldPresentation
                            ? "inline-flex items-center gap-2 rounded-lg border border-white/30 px-4 py-2.5 font-bold text-white transition hover:bg-white hover:text-[#07162f]"
                            : "inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 font-bold text-[#07162f] transition hover:border-[#d6a928]"
                        }
                      >
                        {t("View Profile", "Ver perfil")}
                      </Link>
                    </div>
                  </article>
                );
              }
            )}
          </div>
        ) : (
          <div className="mt-10 rounded-2xl border border-dashed border-white/25 bg-white/10 p-10 text-center">
            <Scale className="mx-auto h-10 w-10 text-[#d6a928]" />

            <h3 className="mt-4 text-2xl font-bold">
              {t("More local firms coming soon", "Próximamente más despachos locales")}
            </h3>

            <p className="mx-auto mt-3 max-w-2xl leading-7 text-slate-300">
              {t("We are continuing to expand this El Paso legal directory. Browse other practice areas to find additional local legal resources and law firms.", "Seguimos ampliando este directorio de El Paso. Explore otras áreas de práctica para encontrar recursos legales y despachos locales.")}
            </p>

            <Link
              to="/"
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#d6a928] px-6 py-3 font-bold text-[#07162f]"
            >
              {t("Browse Practice Areas", "Explorar áreas de práctica")}
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        )}
      </div>
      </section>
</>
  );
}
