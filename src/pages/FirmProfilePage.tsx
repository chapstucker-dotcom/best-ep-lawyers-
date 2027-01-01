import { useVerifiedConsultationAccess } from "@/hooks/useVerifiedConsultationAccess";
import { Crown as PremiumCrown, Award as PremiumAward } from "lucide-react";
import PublishedFirmApproach from "@/components/PublishedFirmApproach";
import { getMarketByKey as resolveAttributionMarket } from "@/data/platformModel";
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import PublicProfileNavigation from "../components/PublicProfileNavigation";

import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";

import {
  Award,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Images,
  Languages,
  Linkedin,
  Facebook,
  Instagram,
  Globe,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  PlayCircle,
  Scale,
  Share2,
  Star,
  UserRound,
  Users,
} from "lucide-react";

import type { Firm } from "../data/types";
import type { AttorneyProfile } from "../data/attorneyTypes";

import { categories } from "../data/categories";
import { ReviewForm } from "../components/ReviewForm";
import LeadCaptureForm from "../components/LeadCaptureForm";
import { getFirmById } from "@/services/firmService";
import { supabase } from "@/lib/supabase";
import { getPlanRules } from "@/config/planRules";
import {
  getMarketByKey,
  getMarketByName,
  getMarketForPracticeArea,
} from "../data/platformModel";
import { trackEvent } from "@/services/analyticsService";

import { getLocalExclusiveShowcase, getLocalShowcasePracticeAreaLink } from "../data/exclusiveShowcases";
import { useSeo } from "../hooks/use-seo";
import { buildFirmProfileSchema, serializeFirmProfileSchema } from "../lib/firmProfileStructuredData";
import firmSeoMetadata from "../data/firmSeoMetadata.json";

const approvedFirmSeo: Record<string, {
  title: string;
  description: string;
  related?: { path: string; label: string };
}> = firmSeoMetadata;
import { usePublicPremiumVideo } from "@/hooks/use-public-premium-video";

type PaidProfilePlacement = {
  firm_id: string;
  legal_market: string;
  plan_key: "category-featured" | "category-exclusive";
};

interface Review {
  id: string;
  reviewer_name: string;
  rating: number;
  title: string | null;
  comment: string;
  created_at: string;
  firm_response: string | null;
  firm_response_at: string | null;
}


type PublicFirm = Firm & {
  practice_areas?: string[] | null;
  description?: string | null;
  blurb?: string | null;
  logo?: string | null;
  logo_url?: string | null;
  specialties?: string[] | null;
  categories?: string[] | null;
  is_featured?: boolean | null;
  featured?: boolean | null;
  is_verified?: boolean | null;
  zip_code?: string | null;
  plan_key?: string | null;
  video_url?: string | null;
  years_experience?: number | string | null;
  team_size?: number | string | null;
  consultation_fee?: number | string | null;
  office_hours?: string | null;
  languages?: string[] | null;
  awards?: string[] | null;
  linkedin_url?: string | null;
  facebook_url?: string | null;
  instagram_url?: string | null;
  google_maps_url?: string | null;
  gallery_urls?: string[] | null;
};


const normalizePlanKey = (value: unknown): string =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

const getVideoEmbedUrl = (value: string): string | null => {
  const trimmed = value.trim();
  if (!trimmed) return null;

  try {
    const url = new URL(
      /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
    );
    const host = url.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com"
    ) {
      const id =
        url.searchParams.get("v") ||
        url.pathname.match(/\/(?:embed|shorts|live)\/([^/?#]+)/)?.[1];
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }

    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const id = url.pathname
        .split("/")
        .filter(Boolean)
        .find((part) => /^\d+$/.test(part));
      return id ? `https://player.vimeo.com/video/${id}` : null;
    }

    return null;
  } catch {
    return null;
  }
};

const getDirectVideoUrl = (value: string): string | null => {
  const trimmed = value.trim();
  if (!trimmed) return null;

  try {
    const url = new URL(
      /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
    );

    return /\.mp4$/i.test(url.pathname) ? url.toString() : null;
  } catch {
    return null;
  }
};

const JM_MUNOZ_ATTORNEY: AttorneyProfile = {
  id: "jm-munoz",
  firm_id: "jm-munoz-law-firm",
  name: 'Jose Manuel "JM" Munoz',
  photo_url: "/jm-munoz.jpg",
  bio: "El Paso attorney representing property owners in denied, underpaid, or delayed property insurance claims, including hail and storm damage insurance matters.",
  specialties: [
    "Property Insurance Claims",
    "Hail & Storm Damage Insurance Claims",
    "Denied Insurance Claims",
    "Underpaid Insurance Claims",
    "Delayed Insurance Claims",
  ],
  email: "jmlaw915@gmail.com",
  phone: "(915) 356-1400",
  display_order: 0,
  is_active: true,
  created_at: "",
  updated_at: "",
};
const DAVID_SAUCEDO_ATTORNEY: AttorneyProfile = {
  id: "david-saucedo",
  firm_id: "david-saucedo",
  name: "David Saucedo",
  title: "Attorney",
  photo_url: "/david-saucedo.jpg",
  bio: "El Paso attorney licensed in Texas, New Mexico, and federal courts, with a practice focused on personal injury, medical malpractice, business and real estate litigation, EB-5 immigrant investor visas, copyright law, and online privacy law.",
  specialties: [
    "Medical Malpractice",
    "Personal Injury",
    "Business & Real Estate Litigation",
    "EB-5 Immigrant Investor Visas",
    "Copyright Law",
    "Online Privacy Law",
  ],
  education: [
    "Mitchell Hamline School of Law",
    "University of Notre Dame, Mendoza College of Business",
    "Tecnologico de Monterrey, International Business",
  ],
  bar_admissions: [
    "Texas",
    "New Mexico",
    "Federal Courts",
  ],
  phone: "1-800-341-6750",
  linkedin_url: "https://www.linkedin.com/in/david-e-saucedo-ii-el-paso/",
  display_order: 0,
  is_active: true,
  created_at: "",
  updated_at: "",
};
const JULIE_AARON_ATTORNEY: AttorneyProfile = {
  id: "julie-aaron",
  firm_id: "julie-aaron-law",
  name: "Julie Aaron",
  title: "Founding Attorney | Criminal Defense",
  photo_url: "/julie-aaron.jpg",
  bar_number: "24146388",
  bio: "Julie Aaron is an El Paso criminal defense and trial attorney whose practice focuses on serious felony allegations, including homicide, capital murder, manslaughter, and state and federal drug charges. Her approach emphasizes individualized defense strategies, careful examination of evidence, constitutional protections, trial preparation, and keeping clients informed throughout the legal process.",
  specialties: [
    "State Criminal Defense",
    "Federal Criminal Defense",
    "Felony Defense",
    "Homicide and Capital Cases",
    "Manslaughter",
    "Drug Charges",
    "Criminal Trial Advocacy",
  ],
  education: [
    "Northeastern University, 2023",
  ],
  bar_admissions: [
    "Texas",
    "Massachusetts (State Bar record)",
    "U.S. District Court, Northern District of Texas",
    "U.S. District Court, Western District of Texas",
  ],
  email: "julie@julieaaronlaw.com",
  phone: "(915) 209-2940",
  display_order: 0,
  is_active: true,
  created_at: "",
  updated_at: "",
};

export default function FirmProfilePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const attribution = (location.state as {
    attribution?: {
      market?: string;
      specialty?: string;
    };
  } | null)?.attribution;
  const { id } = useParams<{ id: string }>();
  const localExclusiveShowcase = getLocalExclusiveShowcase(id);
  const curatedSeo = id && Object.prototype.hasOwnProperty.call(approvedFirmSeo, id)
    ? approvedFirmSeo[id]
    : undefined;
  const relatedPracticeAreaLink =
    getLocalShowcasePracticeAreaLink(id) ?? curatedSeo?.related ?? null;
  const isLocalExclusiveShowcase = Boolean(localExclusiveShowcase);

  const entitledVideoUrl = usePublicPremiumVideo(
    localExclusiveShowcase?.liveFirmId ?? id
  );

  const verifiedConsultationAccess =
    useVerifiedConsultationAccess(
      localExclusiveShowcase?.liveFirmId ?? id
    );

  const [reviews, setReviews] = useState<Review[]>([]);
  const [attorneys, setAttorneys] = useState<AttorneyProfile[]>([]);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [shareMessage, setShareMessage] = useState("");
  const [loadingAttorneys, setLoadingAttorneys] = useState(false);
  const [liveFirm, setLiveFirm] = useState<PublicFirm | null>(null);
  const [loadingFirm, setLoadingFirm] = useState(true);
  const [placementLookup, setPlacementLookup] = useState<{
    profileId: string;
    placements: PaidProfilePlacement[];
  } | null>(null);

  useEffect(() => {
    let active = true;

    setPlacementLookup(null);

    const loadPlacements = async () => {
      if (!supabase || !id) return;

      try {
        const { data, error } = await supabase.rpc(
          "get_public_paid_premium_placements"
        );

        if (error) throw error;

        if (active) {
          setPlacementLookup({
            profileId: id,
            placements: (data ?? []) as PaidProfilePlacement[],
          });
        }
      } catch (error) {
        console.error(
          "Unable to verify profile advertising placement:",
          error
        );
      }
    };

    void loadPlacements();

    return () => {
      active = false;
    };
  }, [id]);

  const currentSeoFirm = liveFirm?.id === id ? liveFirm : null;

  const provisionalSeo = loadingFirm ? curatedSeo : undefined;
  const selectedSeo = currentSeoFirm ? curatedSeo : provisionalSeo;

  const indexableProfile = Boolean(
    (loadingFirm && curatedSeo) ||
    (!loadingFirm && currentSeoFirm)
  );

  const seoDescription =
    currentSeoFirm?.description?.trim() ||
    currentSeoFirm?.blurb?.trim() ||
    (currentSeoFirm
      ? currentSeoFirm.name + ". View firm details, legal services and contact information."
      : "Law firm profile information on El Paso's Best Lawyers.");

  useSeo({
    title: selectedSeo?.title ||
      (currentSeoFirm
        ? currentSeoFirm.name + " | El Paso's Best Lawyers"
        : "Law Firm Profile | El Paso's Best Lawyers"),
    description: selectedSeo?.description || seoDescription,
    path: id ? "/firm/" + id : "/firm",
    robots: indexableProfile ? "index, follow" : "noindex, nofollow",
    canonical: indexableProfile,
  });

  const loadLiveFirm = async (firmId: string) => {
    const { data, error } = await getFirmById(firmId);

    if (error) {
      console.error("Failed to refresh firm details:", error);
      setLiveFirm(null);
      return;
    }

    setLiveFirm((data ?? null) as PublicFirm | null);
  };

  const loadReviews = async (firmId: string) => {
    const { data, error } = await supabase
      .from("reviews")
      .select(`
        id,
        reviewer_name,
        rating,
        title,
        comment,
        created_at,
        firm_response,
        firm_response_at
      `)
      .eq("firm_id", firmId)
      .eq("moderation_status", "published")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Failed to load reviews:", error);
      setReviews([]);
      return;
    }

    setReviews((data ?? []) as Review[]);
  };

  const loadAttorneys = async (firmId: string) => {
    setAttorneys([]);
    setLoadingAttorneys(true);

    const { data, error } = await supabase
      .rpc("epbl_get_public_attorneys", {
        p_firm_id: firmId,
      })
      .order("display_order", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: true, nullsFirst: false })
      .order("id", { ascending: true });

    if (error) {
      console.error("Failed to load attorneys:", error);
      setAttorneys([]);
      setLoadingAttorneys(false);
      return;
    }

    setAttorneys((data ?? []) as AttorneyProfile[]);
    setLoadingAttorneys(false);
  };

  useEffect(() => {
    if (!id) {
      setLoadingFirm(false);
      return;
    }

    let active = true;

    const loadPage = async () => {
      setLoadingFirm(true);

      if (localExclusiveShowcase) {
        if (!active) return;

        setLiveFirm(localExclusiveShowcase.firm as unknown as PublicFirm);
        setReviews([]);
        setAttorneys(localExclusiveShowcase.attorneys);
        setLoadingAttorneys(false);
        setLoadingFirm(false);
        return;
      }

      const { data, error } = await getFirmById(id);

      if (!active) return;

      if (error) {
        console.error("Failed to load firm profile:", error);
        setLiveFirm(null);
        setLoadingFirm(false);
        return;
      }

      setLiveFirm((data ?? null) as PublicFirm | null);
      setLoadingFirm(false);

      if (data) {
        void loadReviews(id);
        if (id === "julie-aaron-law") {
          setAttorneys([JULIE_AARON_ATTORNEY]);
          setLoadingAttorneys(false);
        } else if (id === "jm-munoz-law-firm" || id === "david-saucedo") {
          setAttorneys([id === "jm-munoz-law-firm" ? JM_MUNOZ_ATTORNEY : DAVID_SAUCEDO_ATTORNEY]);
          setLoadingAttorneys(false);
        } else {
          void loadAttorneys(id);
        }
        void trackEvent(id, "profile_view", {
          market: resolveAttributionMarket(attribution?.market)?.key,
          specialty: attribution?.specialty,
        }).catch((trackError) => {
          console.error("Failed to track firm profile view:", trackError);
        });
      }
    };

    void loadPage();

    return () => {
      active = false;
    };
  }, [id]);

  const averageRating = useMemo(() => {
    if (reviews.length === 0) return null;

    const total = reviews.reduce(
      (sum, review) => sum + review.rating,
      0
    );

    return (total / reviews.length).toFixed(1);
  }, [reviews]);

  if (loadingFirm) {
    return (
      <main className="min-h-screen bg-[#F8FAFC]">
        <PublicProfileNavigation />
        <div className="mx-auto max-w-7xl px-6 py-20 text-center text-[#0F2A43]">
          Loading firm profile...
        </div>
      </main>
    );
  }

  if (!liveFirm) {
    return (
      <main className="min-h-screen bg-[#F8FAFC]">
        <PublicProfileNavigation />
        <div className="mx-auto max-w-3xl px-6 py-20 text-center">
          <h1 className="text-3xl font-bold text-[#0F2A43]">Firm profile not found</h1>
          <p className="mt-3 text-gray-600">
            This firm profile is unavailable or may have been removed.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex rounded-lg bg-[#0F2A43] px-5 py-3 font-bold text-white"
          >
            Back to El Paso's Best Lawyers
          </Link>
        </div>
      </main>
    );
  }

  const publicFirm = liveFirm;

  const firmDescription =
    publicFirm.description?.trim() ||
    publicFirm.blurb?.trim() ||
    "";

  const firmSchema = id && curatedSeo && currentSeoFirm && indexableProfile
    ? buildFirmProfileSchema(id, publicFirm.name, firmDescription, publicFirm.website)
    : null;

  const firmLogo =
    publicFirm.logo_url?.trim() ||
    publicFirm.logo?.trim() ||
    "";

  const isFeatured =
    Boolean(publicFirm.is_featured) ||
    Boolean(publicFirm.featured);

  const isVerified =
    Boolean(publicFirm.is_verified);

  const planKey = normalizePlanKey(
    publicFirm.plan_key ?? publicFirm.plan
  );

  const planRules = getPlanRules(planKey);
  const hasLeadFormAccess = verifiedConsultationAccess;
  const trackingFirmId = isLocalExclusiveShowcase
    ? localExclusiveShowcase?.liveFirmId ?? publicFirm.id
    : publicFirm.id;
  const canRequestConsultation = hasLeadFormAccess;

  const isCategoryFeatured =
    planKey === "category_featured" || planKey === "featured";

  const isCategoryExclusive =
    planKey === "category_exclusive" || planKey === "exclusive";

  const verifiedPlacements =
    placementLookup?.profileId === id
      ? placementLookup?.placements ?? null
      : null;

  const purchasedPlacement = verifiedPlacements?.find(
    (placement) =>
      placement.firm_id === publicFirm.id ||
      placement.firm_id === localExclusiveShowcase?.liveFirmId
  );

  const promotionMarket =
    getMarketForPracticeArea(
      localExclusiveShowcase?.exclusivePracticeArea
    ) ??
    getMarketByName(localExclusiveShowcase?.exclusiveCategory) ??
    getMarketByKey(publicFirm.primary_category) ??
    getMarketByName(publicFirm.primary_category) ??
    getMarketForPracticeArea(publicFirm.primary_category) ??
    getMarketByName(publicFirm.category) ??
    getMarketForPracticeArea(publicFirm.category);

  const competingExclusive = verifiedPlacements?.some(
    (placement) =>
      placement.plan_key === "category-exclusive" &&
      (!promotionMarket ||
        placement.legal_market === promotionMarket.key) &&
      placement.firm_id !== publicFirm.id &&
      placement.firm_id !== localExclusiveShowcase?.liveFirmId
  );

  const allowPromotionalBadge =
    verifiedPlacements !== null && !competingExclusive;

  const showGoldAdvertisingBadge = purchasedPlacement
    ? purchasedPlacement.plan_key === "category-exclusive"
    : allowPromotionalBadge && isCategoryExclusive;

  const showSilverAdvertisingBadge = purchasedPlacement
    ? purchasedPlacement.plan_key === "category-featured"
    : allowPromotionalBadge &&
      !isCategoryExclusive &&
      (isCategoryFeatured || isFeatured);

  // Promotional videos come exclusively from trusted local
  // showcase data, never from an unentitled database row.
  const staticShowcaseVideo =
    localExclusiveShowcase?.firm?.video_url;

  const promotionalVideoUrl =
    isLocalExclusiveShowcase &&
    allowPromotionalBadge &&
    !purchasedPlacement &&
    typeof staticShowcaseVideo === "string"
      ? staticShowcaseVideo.trim() || null
      : null;

  const displayVideoUrl =
    entitledVideoUrl ?? promotionalVideoUrl;

  const videoEmbedUrl =
    displayVideoUrl
      ? getVideoEmbedUrl(displayVideoUrl)
      : null;

  // Direct MP4 playback is reserved for existing static
  // promotional demonstrations.
  const directVideoUrl =
    !entitledVideoUrl && promotionalVideoUrl
      ? getDirectVideoUrl(promotionalVideoUrl)
      : null;

  const rawPracticeAreas = [
    ...(publicFirm.practice_areas ?? []),
    ...(publicFirm.specialties?.length
      ? publicFirm.specialties
      : publicFirm.categories ?? []),
  ];

  const normalizedPracticeAreas = rawPracticeAreas
    .map((value) => String(value).trim())
    .filter(Boolean);

  const matchedCategories = categories.filter((category) =>
    normalizedPracticeAreas.some(
      (storedValue) =>
        storedValue.toLowerCase() === category.slug.toLowerCase() ||
        storedValue.toLowerCase() === category.title.toLowerCase()
    )
  );

  const unmatchedPracticeAreas = normalizedPracticeAreas.filter(
    (storedValue) =>
      !categories.some(
        (category) =>
          storedValue.toLowerCase() === category.slug.toLowerCase() ||
          storedValue.toLowerCase() === category.title.toLowerCase()
      )
  );

  const displayedPracticeAreas = [
    ...matchedCategories.map((category) => ({
      key: category.id,
      title: category.title,
    })),
    ...unmatchedPracticeAreas.map((practiceArea) => ({
      key: practiceArea,
      title: practiceArea,
    })),
  ];

  const zipCode =
    publicFirm.zip_code ||
    publicFirm.zip ||
    "";

  const addressParts = [
    publicFirm.address,
    publicFirm.city,
    publicFirm.state,
    zipCode,
  ].filter(Boolean);

  const fullAddress = id === "julie-aaron-law" ? "El Paso, Texas | By appointment only" : addressParts.join(", ");

  const recordContactClick = (
    eventType: "click_phone" | "click_email" | "click_website"
  ) => {
    if (!trackingFirmId) return;

    void trackEvent(trackingFirmId, eventType, {
      market: resolveAttributionMarket(attribution?.market)?.key,
      specialty: attribution?.specialty,
    }).catch((error) => {
      console.error(`Failed to track ${eventType}:`, error);
    });
  };

  const callFirm = (phone: string) => {
    recordContactClick("click_phone");
    window.location.href = `tel:${phone.replace(/[^\d+]/g, "")}`;
  };

  const emailFirm = (email: string) => {
    recordContactClick("click_email");
    window.location.href = `mailto:${email}`;
  };

  const openWebsite = () => {
    if (!publicFirm.website) return;

    recordContactClick("click_website");

    const websiteUrl = /^https?:\/\//i.test(publicFirm.website)
      ? publicFirm.website
      : `https://${publicFirm.website}`;

    window.open(
      websiteUrl,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const shareProfile = async () => {
    const url = window.location.href;
    const title = `${publicFirm.name} | El Paso's Best Lawyers`;

    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setShareMessage("Profile link copied!");
    } catch {
      setShareMessage("Copy this link from your browser address bar to share.");
    }
  };

  const openDirections = () => {
    if (!fullAddress || id === "julie-aaron-law") return;

    const directionsUrl =
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        fullAddress
      )}`;

    window.open(
      directionsUrl,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const openAttorneyProfile = (attorneyId: string) => {
    navigate(`/attorney/${attorneyId}`, { state: location.state });
  };

  const yearsExperience = Number(
    publicFirm.years_experience ?? 0
  );

  const teamSize = Number(
    publicFirm.team_size ?? 0
  );

  const hasFirmStats = yearsExperience > 0 || teamSize > 0;

  const languages =
    Array.isArray(publicFirm.languages)
      ? publicFirm.languages.filter(Boolean)
      : [];

  const awards =
    Array.isArray(publicFirm.awards)
      ? publicFirm.awards.filter(Boolean)
      : [];

  const galleryUrls =
    Array.isArray(publicFirm.gallery_urls)
      ? publicFirm.gallery_urls.filter(Boolean)
      : [];

  const premiumHighlights = [
    (videoEmbedUrl || directVideoUrl)
      ? "Video introduction"
      : null,
    attorneys.length > 0
      ? `${attorneys.length} attorney profile${
          attorneys.length === 1 ? "" : "s"
        }`
      : null,
    reviews.length > 0
      ? `${reviews.length} published review${
          reviews.length === 1 ? "" : "s"
        }`
      : null,
  ].filter(Boolean) as string[];

  return (
    <main className="min-h-screen bg-[#F8FAFC] pb-24">
      {firmSchema && (
        <script id="firm-profile-schema" type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeFirmProfileSchema(firmSchema) }} />
      )}
      <PublicProfileNavigation />

      <div className="mx-auto max-w-[1440px] overflow-hidden bg-white shadow-sm">

        <section className="relative overflow-hidden bg-gradient-to-br from-[#071D2F] via-[#0F2A43] to-[#176B78] px-6 py-12 text-white sm:px-12 sm:py-16">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center">
            {firmLogo ? (
              <img
                src={firmLogo}
                alt={`${publicFirm.name} logo`}
                className="h-36 w-56 max-w-full shrink-0 rounded-2xl border border-white/30 bg-white p-5 object-contain shadow-xl sm:h-44 sm:w-64"
              />
            ) : (
              <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-2xl border-4 border-white/80 bg-white/10 shadow-lg">
                <Building2 className="h-14 w-14 text-white" />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="mb-3 flex flex-wrap gap-2">
                {showGoldAdvertisingBadge && (
                  <span
                    role="img"
                    aria-label="Premium advertising or promotional placement"
                    className="inline-flex h-11 w-14 items-center justify-center rounded-lg border border-[#B88A2D] bg-gradient-to-br from-[#FFF0B3] via-[#D4A62A] to-[#B88720] text-[#654710] shadow-lg"
                  >
                    <PremiumCrown className="h-7 w-7 fill-current" aria-hidden="true" />
                  </span>
                )}

                {showSilverAdvertisingBadge && (
                  <span
                    role="img"
                    aria-label="Featured advertising or promotional placement"
                    className="inline-flex h-10 w-12 items-center justify-center rounded-lg border border-slate-400 bg-gradient-to-br from-white via-slate-200 to-slate-400 text-slate-700 shadow-md"
                  >
                    <PremiumAward className="h-6 w-6" aria-hidden="true" />
                  </span>
                )}

                {purchasedPlacement && (
                  <Badge className="border border-white/30 bg-white/15 text-white">
                    Advertising: {
                      getMarketByKey(purchasedPlacement.legal_market)?.name ??
                      purchasedPlacement.legal_market
                    }
                  </Badge>
                )}
                {isVerified && (
                  <Badge className="border border-white/30 bg-white/15 text-white">
                    Verified Listing
                  </Badge>
                )}
              </div>

              <h1 className="font-serif text-4xl font-semibold leading-tight sm:text-5xl">
                {publicFirm.name}
              </h1>

              {averageRating && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <div
                    className="relative h-5 w-[100px] shrink-0"
                    role="img"
                    aria-label={`${averageRating} out of 5 stars`}
                  >
                    <div className="flex" aria-hidden="true">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className="h-5 w-5 shrink-0 fill-white/20 text-white/70"
                        />
                      ))}
                    </div>
                    <div
                      className="absolute inset-y-0 left-0 overflow-hidden"
                      style={{
                        width: `${Math.max(0, Math.min(100, Number(averageRating) * 20))}%`,
                      }}
                      aria-hidden="true"
                    >
                      <div className="flex w-[100px]">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className="h-5 w-5 shrink-0 fill-[#F5B800] text-[#F5B800]"
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <span className="font-semibold">
                    {averageRating}
                  </span>

                  <span className="text-white/80">
                    ({reviews.length}{" "}
                    {reviews.length === 1 ? "review" : "reviews"})
                  </span>
                </div>
              )}

              {fullAddress && (
                <p className="mt-4 flex items-start gap-2 text-white/90">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0" />
                  <span>{fullAddress}</span>
                </p>
              )}
            </div>
          </div>
        </section>

                <nav aria-label="Firm profile sections" className="flex flex-wrap gap-2 border-b bg-slate-50 px-6 py-4 sm:px-10">
          {[
            { id: "firm-overview", label: "Overview" },
            { id: "their-approach", label: "Their Approach" },
            { id: "firm-practice-areas", label: "Practice Areas" },
            { id: "firm-legal-team", label: "Legal Team" },
            ...(canRequestConsultation
              ? [{ id: `consultation-form-${publicFirm.id}`, label: "Consultation" }]
              : []),
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => document.getElementById(item.id)?.scrollIntoView({ behavior: "smooth", block: "start" })}
              className="rounded-lg px-4 py-3 text-sm font-semibold text-[#0F2A43] transition hover:bg-white hover:text-teal-700"
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex flex-wrap items-center gap-3 border-b bg-white px-6 py-3 sm:px-8">
          <Button type="button" variant="outline" onClick={() => void shareProfile()}>
            <Share2 className="mr-2 h-4 w-4" />
            Share Profile
          </Button>
          {shareMessage && <span role="status" className="text-sm text-[#0F2A43]">{shareMessage}</span>}
        </div>

        <section className="border-b bg-white px-6 py-4 sm:px-8">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {premiumHighlights.length > 0 ? (
              premiumHighlights.map((highlight) => (
                <div
                  key={highlight}
                  className="flex items-center gap-2 text-sm font-semibold text-[#0F2A43]"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1FA8A1]" />
                  <span>{highlight}</span>
                </div>
              ))
            ) : (
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0F2A43]">
                <CheckCircle2 className="h-4 w-4 text-[#1FA8A1]" />
                Professional local firm profile
              </div>
            )}
          </div>
        </section>

        {publicFirm.consultation_free === true && (
          <div className="border-b bg-emerald-50 px-6 py-3 text-sm font-semibold text-emerald-800 sm:px-8">
            <span className="inline-flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> Free Initial Consultation Available</span>
          </div>
        )}

        <div className="space-y-10 px-6 py-9 sm:px-10">
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {publicFirm.phone && (
              <Button
                type="button"
                className="h-12 bg-[#1FA8A1] text-base hover:bg-[#178D87]"
                onClick={() => callFirm(publicFirm.phone)}
              >
                <Phone className="mr-2 h-5 w-5" />
                Call Firm
              </Button>
            )}

            {publicFirm.email && (
              <Button
                type="button"
                variant="outline"
                className="h-12 text-base"
                onClick={() => emailFirm(publicFirm.email)}
              >
                <Mail className="mr-2 h-5 w-5" />
                Email Firm
              </Button>
            )}

            {publicFirm.website && (
              <Button
                type="button"
                variant="outline"
                className="h-12 text-base"
                onClick={openWebsite}
              >
                <Globe className="mr-2 h-5 w-5" />
                Visit Website
              </Button>
            )}

            {fullAddress && id !== "julie-aaron-law" && (
              <Button
                type="button"
                variant="outline"
                className="h-12 text-base"
                onClick={openDirections}
              >
                <MapPin className="mr-2 h-5 w-5" />
                Directions
              </Button>
            )}
          </section>

                    {(videoEmbedUrl || directVideoUrl) && (
            <section className="mx-auto w-full max-w-4xl overflow-hidden rounded-2xl border border-[#D4A62A]/40 bg-[#0F2A43] shadow-lg">
              <div className="border-b border-white/10 px-6 py-4 text-white">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#D4A62A]">
                  {isCategoryExclusive
                    ? "Firm Video Introduction"
                    : "Featured Video Introduction"}
                </p>

                <h3 className="mt-2 flex items-center gap-2 text-xl font-bold">
                  <PlayCircle className="h-5 w-5 text-[#D4A62A]" />
                  Meet {publicFirm.name}
                </h3>
              </div>

              <div className="aspect-video w-full overflow-hidden bg-black">
                {directVideoUrl ? (
                  <video
                    controls
                    playsInline
                    preload="metadata"
                    className="h-full w-full"
                    title={`${publicFirm.name} introduction video`}
                  >
                    <source src={directVideoUrl} type="video/mp4" />
                    Your browser does not support HTML5 video.
                  </video>
                ) : videoEmbedUrl ? (
                  <iframe
                    src={videoEmbedUrl}
                    title={`${publicFirm.name} introduction video`}
                    className="h-full w-full"
                    loading="lazy"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                ) : null}
              </div>
            </section>
          )}
          {hasFirmStats && (
            <section className="grid gap-4 sm:grid-cols-3">
              {yearsExperience > 0 && (
                <div className="rounded-2xl border bg-white p-5 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F2A43] text-[#D4A62A]">
                      <CalendarDays className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-[#0F2A43]">
                        {yearsExperience}+
                      </p>
                      <p className="text-sm text-gray-600">
                        Years of experience
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {teamSize > 0 && (
                <div className="rounded-2xl border bg-white p-5 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F2A43] text-[#D4A62A]">
                      <Users className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-[#0F2A43]">
                        {teamSize}
                      </p>
                      <p className="text-sm text-gray-600">
                        Team members
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}

          <section id="firm-overview" className="scroll-mt-24 grid gap-6 lg:grid-cols-[1.7fr_0.8fr]">
            <div className="rounded-2xl border bg-white p-6 shadow-sm">
              <h3 className="mb-4 text-2xl font-bold text-[#0F2A43]">
                Meet the Firm
              </h3>

              {firmDescription ? (
                <p className="whitespace-pre-line text-base leading-7 text-gray-600">
                  {firmDescription}
                </p>
              ) : (
                <p className="text-gray-500">
                  This firm has not added a full description yet.
                </p>
              )}

            </div>

            <aside className="rounded-2xl border bg-gray-50 p-6">
              <h3 className="mb-4 text-xl font-bold text-[#0F2A43]">
                Firm Information
              </h3>

              <div className="space-y-4 text-sm">
                {publicFirm.phone && (
                  <a
                    href={`tel:${publicFirm.phone}`}
                    onClick={() => recordContactClick("click_phone")}
                    className="flex items-start gap-3 text-gray-700 hover:text-[#1FA8A1]"
                  >
                    <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[#1FA8A1]" />
                    <span>{publicFirm.phone}</span>
                  </a>
                )}

                {publicFirm.email && (
                  <a
                    href={`mailto:${publicFirm.email}`}
                    onClick={() => recordContactClick("click_email")}
                    className="flex items-start gap-3 break-all text-gray-700 hover:text-[#1FA8A1]"
                  >
                    <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#1FA8A1]" />
                    <span>{publicFirm.email}</span>
                  </a>
                )}

                {publicFirm.website && (
                  <button
                    type="button"
                    onClick={openWebsite}
                    className="flex items-start gap-3 text-left text-gray-700 hover:text-[#1FA8A1]"
                  >
                    <Globe className="mt-0.5 h-5 w-5 shrink-0 text-[#1FA8A1]" />
                    <span className="break-all">
                      {publicFirm.website}
                    </span>
                  </button>
                )}

                {id === "julie-aaron-law" ? (
                  <div className="flex items-start gap-3 text-gray-700">
                    <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#1FA8A1]" />
                    <span>
                      El Paso, Texas
                      <br />
                      Office visits by appointment only.
                    </span>
                  </div>
                ) : fullAddress && (
                  <button
                    type="button"
                    onClick={openDirections}
                    className="flex items-start gap-3 text-left text-gray-700 hover:text-[#1FA8A1]"
                  >
                    <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#1FA8A1]" />
                    <span>{fullAddress}</span>
                  </button>
                )}
              </div>
            </aside>
          </section>

                    <PublishedFirmApproach
            key={String(trackingFirmId)}
            firmId={String(trackingFirmId)}
          >
<section id="their-approach" className="scroll-mt-24 rounded-3xl border border-slate-200 bg-[#F5F7FA] p-7 sm:p-10">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-teal-700">
              Finding the Right Fit
            </p>

            <h2 className="font-serif text-3xl font-semibold text-[#0F2A43] sm:text-4xl">
              Their Approach
            </h2>

            <p className="mt-4 max-w-3xl leading-7 text-slate-600">
              Understanding how a law firm works can help you make
              a more informed decision. Use your initial conversation
              to learn about the firm's approach to the following areas.
            </p>

            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              {[
                {
                  icon: MessageSquare,
                  title: "Communication",
                  detail: "Ask how the firm communicates case updates and responds to client questions.",
                },
                {
                  icon: Users,
                  title: "Client Experience",
                  detail: "Discuss who will handle your matter and what to expect throughout the legal process.",
                },
                {
                  icon: Scale,
                  title: "Legal Strategy",
                  detail: "Learn how the firm evaluates your circumstances, explains options and develops a legal strategy.",
                },
                {
                  icon: CalendarDays,
                  title: "Consultations & Fees",
                  detail: "Ask about consultation availability, fee arrangements and anticipated next steps.",
                },
              ].map(({ icon: Icon, title, detail }) => (
                <article key={title} className="rounded-2xl border border-slate-200 bg-white p-6">
                  <Icon className="mb-4 h-7 w-7 text-teal-700" aria-hidden="true" />
                  <h3 className="font-serif text-xl font-semibold text-[#0F2A43]">
                    {title}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-slate-600">
                    {detail}
                  </p>
                </article>
              ))}
            </div>

            <p className="mt-6 text-xs leading-6 text-slate-500">
              These are suggested consultation topics, not representations
              or guarantees about this firm's services.
            </p>
          </section>
          </PublishedFirmApproach>
<section id="firm-practice-areas" className="scroll-mt-24 rounded-2xl border bg-white p-7 shadow-sm">
            <h3 className="mb-4 text-2xl font-bold text-[#0F2A43]">
              Practice Areas
            </h3>

            {displayedPracticeAreas.length > 0 ? (
              <div className="flex flex-wrap gap-3">
                {displayedPracticeAreas.map((practiceArea) => (
                  <Badge
                    key={practiceArea.key}
                    variant="secondary"
                    className="rounded-full px-4 py-2 text-sm"
                  >
                    {practiceArea.title}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-gray-500">
                No practice areas have been added yet.
              </p>
            )}
          </section>

          {relatedPracticeAreaLink && (
            <p className="mb-6 pl-1 text-sm">
              <Link
                to={relatedPracticeAreaLink.path}
                className="font-semibold text-[#0F2A43] underline-offset-4 hover:underline"
              >
                {relatedPracticeAreaLink.label}
              </Link>
            </p>
          )}
          <section id="firm-legal-team" className="scroll-mt-24">
            <h3 className="mb-5 flex items-center gap-2 text-2xl font-bold text-[#0F2A43]">
              <UserRound className="h-6 w-6" />
              Meet the Legal Team ({attorneys.length})
            </h3>

            {loadingAttorneys ? (
              <div className="rounded-2xl border p-8 text-center text-gray-500">
                Loading attorneys...
              </div>
            ) : attorneys.length === 0 ? (
              <div className="rounded-2xl border p-8 text-center text-gray-500">
                No attorney profiles have been added yet.
              </div>
            ) : (
              <div className={attorneys.length === 1 ? "grid gap-5" : "grid gap-5 lg:grid-cols-2"}>
                {attorneys.map((attorney) => (
                  <article
                    key={attorney.id}
                    className="h-full overflow-hidden rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#D4A62A]/50 hover:shadow-xl"
                  >
                    <div className="flex flex-col gap-5 sm:flex-row">
                      {attorney.photo_url ? (
                        <img
                          src={attorney.photo_url}
                          alt={attorney.name}
                          className={id === "julie-aaron-law" ? "h-72 w-48 max-w-full shrink-0 self-center rounded-2xl object-cover object-top shadow-md sm:self-start" : "h-48 w-36 max-w-full shrink-0 rounded-xl object-cover object-top shadow-sm"}
                        />
                      ) : (
                        <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-2xl bg-gray-100 text-4xl font-bold text-gray-400">
                          {attorney.name.charAt(0).toUpperCase()}
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <h4 className="text-xl font-bold text-[#0F2A43]">
                          {attorney.name}
                        </h4>

                        {attorney.title && (
                          <p className="mt-1 font-medium text-gray-600">
                            {attorney.title}
                          </p>
                        )}

                        {attorney.bar_number && (
                          <p className="mt-2 text-sm font-medium text-gray-500">
                            Texas Bar Card No. {attorney.bar_number}
                          </p>
                        )}

                        {attorney.bio && (
                          <p className="mt-3 leading-6 text-gray-600">
                            {attorney.bio}
                          </p>
                        )}

                        {id === "julie-aaron-law" && attorney.id === "julie-aaron" && (
                          <div className="mt-5 rounded-xl border border-[#1FA8A1]/20 bg-slate-50 p-4">
                            <h5 className="mb-3 text-lg font-bold text-[#0F2A43]">
                              Professional Credentials
                            </h5>
                            <dl className="grid gap-4 text-sm text-gray-700">
                              <div>
                                <dt className="font-semibold text-[#0F2A43]">Legal Education</dt>
                                <dd>Northeastern University, May 2023</dd>
                              </div>
                              <div>
                                <dt className="font-semibold text-[#0F2A43]">State Bar Admissions</dt>
                                <dd>Texas, April 2025</dd>
                                <dd>Massachusetts, as listed in her Texas State Bar record</dd>
                              </div>
                              <div>
                                <dt className="font-semibold text-[#0F2A43]">Federal Court Admissions</dt>
                                <dd>U.S. District Court, Northern District of Texas</dd>
                                <dd>U.S. District Court, Western District of Texas</dd>
                              </div>
                            </dl>
                            <a
                              href="https://www.texasbar.com/AM/Template.cfm?ContactID=389502&Section=Find_A_Lawyer&template=%2FCustomsource%2FMemberDirectory%2FMemberDirectoryDetail.cfm"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-4 inline-flex text-sm font-semibold text-[#0F766E] hover:underline"
                            >
                              View State Bar of Texas Record
                            </a>
                          </div>
                        )}

                        {attorney.specialties?.length > 0 && (
                          <div className="mt-4 flex flex-wrap gap-2">
                            {attorney.specialties.map(
                              (specialty, index) => (
                                <Badge
                                  key={`${specialty}-${index}`}
                                  variant="secondary"
                                  className="rounded-full"
                                >
                                  {specialty}
                                </Badge>
                              )
                            )}
                          </div>
                        )}

                        <div className="mt-5 flex flex-wrap gap-3">
                          {attorney.email && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              asChild
                            >
                              <a href={`mailto:${attorney.email}`} onClick={() => recordContactClick("click_email")}>
                                <Mail className="mr-2 h-4 w-4" />
                                Email
                              </a>
                            </Button>
                          )}

                          {attorney.phone && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              asChild
                            >
                              <a href={`tel:${attorney.phone}`} onClick={() => recordContactClick("click_phone")}>
                                <Phone className="mr-2 h-4 w-4" />
                                Call
                              </a>
                            </Button>
                          )}

                          {attorney.linkedin_url && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              asChild
                            >
                              <a
                                href={
                                  /^https?:\/\//i.test(attorney.linkedin_url)
                                    ? attorney.linkedin_url
                                    : `https://${attorney.linkedin_url}`
                                }
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                LinkedIn
                              </a>
                            </Button>
                          )}

                          {!isLocalExclusiveShowcase && attorney.id !== "jm-munoz" && attorney.id !== "david-saucedo" && attorney.id !== "julie-aaron" && (
                            <Button
                              type="button"
                              size="sm"
                              className="bg-[#1FA8A1] hover:bg-[#178D87]"
                              onClick={() =>
                                openAttorneyProfile(attorney.id)
                              }
                            >
                              View Full Profile
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {(publicFirm.office_hours ||
            languages.length > 0 ||
            awards.length > 0) && (
            <section className="grid gap-6 lg:grid-cols-3">
              {publicFirm.office_hours && (
                <div className="rounded-2xl border bg-white p-6 shadow-sm">
                  <div className="flex items-center gap-3">
                    <Clock3 className="h-5 w-5 text-[#1FA8A1]" />
                    <h3 className="text-lg font-bold text-[#0F2A43]">
                      Office Hours
                    </h3>
                  </div>
                  <p className="mt-4 whitespace-pre-line text-sm leading-7 text-gray-700">
                    {publicFirm.office_hours}
                  </p>
                </div>
              )}

              {languages.length > 0 && (
                <div className="rounded-2xl border bg-white p-6 shadow-sm">
                  <div className="flex items-center gap-3">
                    <Languages className="h-5 w-5 text-[#1FA8A1]" />
                    <h3 className="text-lg font-bold text-[#0F2A43]">
                      Languages Spoken
                    </h3>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {languages.map((language) => (
                      <Badge key={language} variant="secondary">
                        {language}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {awards.length > 0 && (
                <div className="rounded-2xl border bg-white p-6 shadow-sm">
                  <div className="flex items-center gap-3">
                    <Award className="h-5 w-5 text-[#D4A62A]" />
                    <h3 className="text-lg font-bold text-[#0F2A43]">
                      Awards & Recognition
                    </h3>
                  </div>
                  <ul className="mt-4 space-y-3 text-sm text-gray-700">
                    {awards.map((award) => (
                      <li key={award} className="flex gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1FA8A1]" />
                        <span>{award}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {galleryUrls.length > 0 && (
            <section>
              <div className="mb-4 flex items-center gap-3">
                <Images className="h-5 w-5 text-[#1FA8A1]" />
                <h3 className="text-xl font-bold text-[#0F2A43]">
                  Firm Gallery
                </h3>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {galleryUrls.map((url, index) => (
                  <img
                    key={`${url}-${index}`}
                    src={url}
                    alt={`${publicFirm.name} gallery image ${index + 1}`}
                    className="aspect-[4/3] w-full rounded-2xl border object-cover shadow-sm"
                    loading="lazy"
                  />
                ))}
              </div>
            </section>
          )}

          {(publicFirm.google_maps_url ||
            publicFirm.linkedin_url ||
            publicFirm.facebook_url ||
            publicFirm.instagram_url) && (
            <section className="rounded-2xl border bg-gray-50 p-6">
              <h3 className="text-xl font-bold text-[#0F2A43]">
                Connect With the Firm
              </h3>

              <div className="mt-4 flex flex-wrap gap-3">
                {publicFirm.google_maps_url && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      window.open(
                        publicFirm.google_maps_url!,
                        "_blank",
                        "noopener,noreferrer"
                      )
                    }
                  >
                    <MapPin className="mr-2 h-4 w-4" />
                    View on Google Maps
                    <ExternalLink className="ml-2 h-3.5 w-3.5" />
                  </Button>
                )}

                {publicFirm.linkedin_url && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      window.open(publicFirm.linkedin_url!, "_blank", "noopener,noreferrer")
                    }
                  >
                    <Linkedin className="mr-2 h-4 w-4" />
                    LinkedIn
                  </Button>
                )}

                {publicFirm.facebook_url && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      window.open(publicFirm.facebook_url!, "_blank", "noopener,noreferrer")
                    }
                  >
                    <Facebook className="mr-2 h-4 w-4" />
                    Facebook
                  </Button>
                )}

                {publicFirm.instagram_url && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      window.open(publicFirm.instagram_url!, "_blank", "noopener,noreferrer")
                    }
                  >
                    <Instagram className="mr-2 h-4 w-4" />
                    Instagram
                  </Button>
                )}
              </div>
            </section>
          )}

         {canRequestConsultation && (
            <div
              id={`consultation-form-${publicFirm.id}`}
              className="scroll-mt-24"
            >
              <LeadCaptureForm
                firmId={trackingFirmId}
                firmName={publicFirm.name}
                firmEmail={publicFirm.email}
                practiceArea={displayedPracticeAreas[0]?.title}
              />
            </div>
          )}

          {localExclusiveShowcase?.testimonials ? (
            <section className="rounded-2xl border bg-white p-6 shadow-sm">
              <div className="mb-5">
                <h3 className="flex items-center gap-2 text-2xl font-bold text-[#0F2A43]">
                  <MessageSquare className="h-6 w-6" />
                  {localExclusiveShowcase.testimonials.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-gray-500">
                  {localExclusiveShowcase.testimonials.disclosure}
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {localExclusiveShowcase.testimonials.items.map((testimonial) => (
                  <article
                    key={`${testimonial.author}-${testimonial.quote}`}
                    className="rounded-xl border bg-gray-50 p-5"
                  >
                    <p className="leading-6 text-gray-700">
                      {testimonial.quote}
                    </p>
                    <p className="mt-4 border-t pt-3 font-semibold text-[#0F2A43]">
                      {testimonial.author}
                    </p>
                  </article>
                ))}
              </div>
              <div className="mt-5">
                <Button asChild variant="outline">
                  <a
                    href={localExclusiveShowcase.testimonials.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {localExclusiveShowcase.testimonials.sourceLabel}
                  </a>
                </Button>
              </div>
            </section>
          ) : isLocalExclusiveShowcase ? null : (
            <section className="rounded-2xl border bg-white p-6 shadow-sm">
              {id === "julie-aaron-law" && (
                <div className="mb-8 border-b pb-8">
                  <h3 className="text-2xl font-bold text-[#0F2A43]">
                    Case Results &amp; Client Testimonials
                  </h3>
                  <p className="mt-3 leading-7 text-gray-600">
                    Learn more about Julie Aaron Law through case results and
                    client testimonials published on the firm's official website.
                  </p>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <a
                      href="https://julieaaronlaw.com/#reviews"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-xl border border-[#1FA8A1]/30 bg-slate-50 p-5 transition hover:border-[#1FA8A1] hover:shadow-md"
                    >
                      <h4 className="font-bold text-[#0F2A43]">
                        Published Case Results
                      </h4>
                      <p className="mt-2 text-sm text-gray-600">
                        The firm reports that Julie Aaron and her co-counsel secured an acquittal on all four federal felony counts in a case carrying a potential sentence of ten years to life.
                      </p>
                      <span className="mt-3 inline-block font-semibold text-[#0F766E]">
                        Visit Website and Select See More Results
                      </span>
                    </a>

                    <a
                      href="https://julieaaronlaw.com/#reviews"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-xl border border-[#1FA8A1]/30 bg-slate-50 p-5 transition hover:border-[#1FA8A1] hover:shadow-md"
                    >
                      <h4 className="font-bold text-[#0F2A43]">
                        Client Testimonials
                      </h4>
                      <p className="mt-2 text-sm text-gray-600">
                        Read testimonials on the firm's website.
                      </p>
                      <span className="mt-3 inline-block font-semibold text-[#0F766E]">
                        Read Testimonials
                      </span>
                    </a>
                  </div>

                  <p className="mt-4 text-xs leading-6 text-gray-500">
                    External results and testimonials are provided by the firm
                    and have not been independently verified by EPBL.
                    Past results do not guarantee a similar outcome.
                    Every legal matter is different.
                  </p>

                  <div className="mt-6 rounded-xl bg-slate-50 p-5">
                    <h4 className="font-bold text-[#0F2A43]">
                      Criminal Defense Legal Resources
                    </h4>
                    <div className="mt-3 grid gap-3 text-sm font-medium text-[#0F766E]">
                      <a href="/el-paso-criminal-defense-lawyers/" className="hover:underline">
                        El Paso Criminal Defense Lawyers
                      </a>
                      <a href="/el-paso-federal-criminal-defense-lawyers/" className="hover:underline">
                        Federal Criminal Defense in El Paso
                      </a>
                      <a href="/el-paso-felony-lawyers/" className="hover:underline">
                        Felony Defense in El Paso
                      </a>
                      <a href="/guides/what-to-do-after-arrest-el-paso/" className="hover:underline">
                        What to Do After an Arrest in El Paso
                      </a>
                    </div>
                  </div>
                </div>
              )}

              <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                <h3 className="flex items-center gap-2 text-2xl font-bold text-[#0F2A43]">
                  <MessageSquare className="h-6 w-6" />
                  {id === "julie-aaron-law" ? "EPBL Client Reviews" : "Client Reviews"} ({reviews.length})
                </h3>

                <Button
                  type="button"
                  onClick={() =>
                    setShowReviewForm((current) => !current)
                  }
                >
                  {showReviewForm ? "Cancel" : "Write a Review"}
                </Button>
              </div>

              {showReviewForm && (
                <div className="mb-6 rounded-xl border bg-gray-50 p-4">
                  <ReviewForm
                    firmId={publicFirm.id}
                    firmName={publicFirm.name}
                    onSuccess={() => {
                      setShowReviewForm(false);
                      void loadReviews(publicFirm.id);
                    }}
                  />
                </div>
              )}

              {reviews.length === 0 ? (
                <div className="rounded-xl border border-dashed p-8 text-center text-gray-500">
                  {id === "julie-aaron-law" ? "No reviews submitted directly to EPBL yet. See the external testimonials above." : "No published reviews yet."}
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {reviews.map((review) => (
                    <article
                      key={review.id}
                      className="rounded-xl border bg-gray-50 p-5"
                    >
                      <div className="mb-3 flex">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-5 w-5 ${
                              review.rating >= star
                                ? "fill-[#F5B800] text-[#F5B800]"
                                : "text-gray-300"
                            }`}
                          />
                        ))}
                      </div>

                      {review.title && (
                        <h4 className="font-bold text-[#0F2A43]">
                          {review.title}
                        </h4>
                      )}

                      <p className="mt-2 leading-6 text-gray-600">
                        {review.comment}
                      </p>

                      <div className="mt-4 border-t pt-3">
                        <p className="font-medium text-gray-800">
                          {review.reviewer_name}
                        </p>

                        <p className="text-xs text-gray-500">
                          {new Date(
                            review.created_at
                          ).toLocaleDateString()}
                        </p>
                      </div>

                      {review.firm_response && (
                        <div className="mt-4 rounded-lg border border-[#1FA8A1]/20 bg-white p-4">
                          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-[#0F2A43]">
                              Response from the firm
                            </p>

                            {review.firm_response_at && (
                              <p className="text-xs text-gray-500">
                                {new Date(review.firm_response_at).toLocaleDateString()}
                              </p>
                            )}
                          </div>

                          <p className="text-sm leading-6 text-gray-600">
                            {review.firm_response}
                          </p>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          <section className="sticky bottom-0 z-10 -mx-6 border-t bg-white/95 px-6 py-4 shadow-[0_-8px_24px_rgba(15,42,67,0.10)] backdrop-blur sm:-mx-8 sm:px-8">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="font-bold text-[#0F2A43]">
                  Ready to speak with {publicFirm.name}?
                </p>

                <p className="text-sm text-gray-600">
                  {id === "julie-aaron-law"
                    ? "Call or email the firm to arrange an appointment, or visit the firm's website."
                    : canRequestConsultation
                    ? "Call, email, visit the firm's website, get directions, or request a consultation."
                    : "Call, email, visit the firm's website, or get directions."}
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                {publicFirm.phone && (
                  <Button
                    asChild
                    className="bg-[#1FA8A1] hover:bg-[#178D87]"
                  >
                    <a
                      href={`tel:${publicFirm.phone.replace(
                        /[^\d+]/g,
                        ""
                      )}`}
                      onClick={() => recordContactClick("click_phone")}
                    >
                      <Phone className="mr-2 h-4 w-4" />
                      Call Firm
                    </a>
                  </Button>
                )}

                {publicFirm.email && (
                  <Button asChild variant="outline">
                    <a href={`mailto:${publicFirm.email}`} onClick={() => recordContactClick("click_email")}>
                      <Mail className="mr-2 h-4 w-4" />
                      Email Firm
                    </a>
                  </Button>
                )}

                {publicFirm.website && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={openWebsite}
                  >
                    <Globe className="mr-2 h-4 w-4" />
                    Website
                  </Button>
                )}

                {fullAddress && id !== "julie-aaron-law" && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={openDirections}
                  >
                    <MapPin className="mr-2 h-4 w-4" />
                    Directions
                  </Button>
                )}

                {canRequestConsultation && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      document
                        .getElementById(
                          `consultation-form-${publicFirm.id}`
                        )
                        ?.scrollIntoView({
                          behavior: "smooth",
                          block: "start",
                        });
                    }}
                  >
                    <CalendarDays className="mr-2 h-4 w-4" />
                    Request Consultation
                  </Button>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
