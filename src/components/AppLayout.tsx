import SeoPracticeAreaLinks from "./SeoPracticeAreaLinks";
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import type { ProfileNavigationState } from './PublicProfileNavigation';




import Hero from './Hero';
import FirmCard from './FirmCard';
import LeadCaptureForm from './LeadCaptureForm';
import ArticleCard from './ArticleCard';


import SearchFilters from './SearchFilters';
import Footer from './Footer';

import { getAllFirms } from '@/services/firmService';
import { supabase } from '@/lib/supabase';
import {
  categories,
  getPracticeAreaTitle,
} from '../data/categories';
import { articles } from '../data/articles';
import {
  getMarketByKey,
  getMarketByName,
  getMarketForPracticeArea,
  getPracticeAreaByValue,
} from '../data/platformModel';

import { getLocalExclusiveShowcase } from '../data/exclusiveShowcases';
import { CARTER_DEMO_FIRM_ID } from '../data/carterExclusiveDemo';
import { CESAR_ORNELAS_DEMO_FIRM_ID } from '../data/cesarOrnelasExclusiveDemo';
import { LABINOTI_DEMO_FIRM_ID } from '../data/labinotiExclusiveDemo';
import { LOZANO_MEZA_DEMO_FIRM_ID } from '../data/lozanoMezaExclusiveDemo';
import { SCHERR_LEGATE_DEMO_FIRM_ID } from '../data/scherrLegateExclusiveDemo';

import { getPlanRules } from '@/config/planRules';

import type { Firm } from '../data/types';
import { resolveDirectoryArea, scoreDirectoryCategory, scoreDirectoryText } from '../data/directorySearch';
import { suggestPracticeAreas } from '../data/guidedDiscovery';

import {
  Award,
  BriefcaseBusiness,
  Building2,
  Car,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Crown,
  MapPin,
  Phone,
  ChevronUp,
  Gavel,
  HeartHandshake,
  Home,
  Landmark,
  Loader2,
  Scale,
  Shield,
  Users,
} from 'lucide-react';

const HOMEPAGE_CATEGORY_SLUGS = [
  'personal-injury',
  'criminal-defense',
  'family-law',
  'immigration',
  'estate-planning',
  'employment-law',
  'real-estate',
  'business-law',
];

const CATEGORY_ICONS: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  'personal-injury': HeartHandshake,
  'criminal-defense': Shield,
  'family-law': Users,
  immigration: Landmark,
  'estate-planning': Scale,
  'business-law': BriefcaseBusiness,
  'real-estate': Home,
  'employment-law': Building2,
  bankruptcy: Gavel,
  'dwi-dui': Car,
  probate: Scale,
  'civil-litigation': Gavel,
  'landlord-tenant': Home,
  'protective-orders': Shield,
  'prenuptial-agreements': Users,
};

type RankedFirm = Firm & {
  plan?: string | null;
  plan_key?: string | null;
  is_featured?: boolean | null;
  featured?: boolean | null;
  created_at?: string | null;
};

const getFirmPlanKey = (firm: Firm): string => {
  const rankedFirm = firm as RankedFirm;

  return String(
    rankedFirm.plan_key ??
      rankedFirm.plan ??
      'free'
  )
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
};

const getFirmRank = (firm: Firm): number => {
  const rules = getPlanRules(
    getFirmPlanKey(firm)
  );

  if (rules.categoryOwner) return 4;
  if (rules.featuredPlacement) return 3;
  if (rules.id === 'expert') return 2;

  return 1;
};

const rotateFeaturedFirms = (
  firms: Firm[]
): Firm[] => {
  if (firms.length <= 1) return firms;

  // Rotates once per day so Featured firms share exposure
  // without changing order while a visitor is browsing.
  const dayNumber = Math.floor(
    Date.now() / 86_400_000
  );
  const offset = dayNumber % firms.length;

  return [
    ...firms.slice(offset),
    ...firms.slice(0, offset),
  ];
};

type PaidPlacement = {
  firm_id: string;
  legal_market: string;
  plan_key: "category-featured" | "category-exclusive";
};

type CommercialHomepageFirm = Firm & {
  paidPlacementMarket?: string;
};

const getFeaturedCategory = (firm: Firm): string => {
  const purchasedMarket =
    (firm as CommercialHomepageFirm).paidPlacementMarket;

  if (purchasedMarket) {
    return getMarketByKey(purchasedMarket)?.name ?? purchasedMarket;
  }

  const exclusiveCategory = getLocalExclusiveShowcase(firm.id)?.exclusiveCategory?.trim();

  if (exclusiveCategory) return exclusiveCategory;
  const premiumFirm = firm as Firm & {
    primary_category?: string | null;
    category?: string | null;
  };

  return String(
    premiumFirm.primary_category ??
      premiumFirm.category ??
      'Featured Practice Area'
  ).trim();
};

const getHomepageFeaturedFirm = (firm: Firm): Firm => {
  const featuredCategory = getFeaturedCategory(firm);

  // The homepage premium card intentionally shows only the category
  // attached to the paid placement. Other profile practice areas remain
  // available on the firm's full profile and elsewhere in the directory.
  return {
    ...firm,
    category: featuredCategory,
    primary_category: featuredCategory,
    practice_areas: [featuredCategory],
    specialties: [],
    categories: [],
    description: null,
    bio: null,
  } as Firm;
};

type HomepageFirm = Firm & {
  logo_url?: string | null;
  image_url?: string | null;
  primary_category?: string | null;
  category?: string | null;
  phone?: string | null;
  city?: string | null;
  state?: string | null;
};

const getHomepageFirmLogo = (firm: Firm): string => {
  const homepageFirm = firm as HomepageFirm;
  return String(
    homepageFirm.logo_url ??
      homepageFirm.image_url ??
      ''
  ).trim();
};

const getHomepageFirmLocation = (firm: Firm): string => {
  const homepageFirm = firm as HomepageFirm;
  const city = String(homepageFirm.city ?? 'El Paso').trim();
  const state = String(homepageFirm.state ?? 'TX').trim();
  return [city, state].filter(Boolean).join(', ');
};

const getHomepageFirmInitials = (firm: Firm): string =>
  String(firm.name ?? 'Law Firm')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');



export default function AppLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [firms, setFirms] = useState<Firm[]>([]);
  const [paidPlacements, setPaidPlacements] =
    useState<PaidPlacement[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [featuredStartIndex, setFeaturedStartIndex] = useState(0);
  const [featuredPaused, setFeaturedPaused] = useState(false);
  // Rotate the five visible Gold positions on each homepage visit.
  const [exclusiveVisitOffset] = useState(() => {
    try {
      const key = 'epbl-exclusive-visit-offset';
      const previous = Number(window.sessionStorage.getItem(key) ?? '-1');
      const next = Number.isSafeInteger(previous) && previous >= -1
        ? previous + 1
        : 0;
      window.sessionStorage.setItem(key, String(next));
      return next;
    } catch {
      return 0;
    }
  });


  const [searchQuery, setSearchQuery] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [suggestedSearchAreas, setSuggestedSearchAreas] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] =
    useState('all');
  const [featuredOnly, setFeaturedOnly] =
    useState(false);
  const [freeConsultationOnly, setFreeConsultationOnly] = useState(false);
  const [sortBy, setSortBy] =
    useState('relevance');

  useEffect(() => {
    if (location.hash !== '#search') return;
    const saved = (location.state as ProfileNavigationState | null)?.directoryReturn;
    setSearchQuery(saved?.searchQuery ?? '');
    setSearchInput(saved?.searchInput ?? '');
    setSuggestedSearchAreas(saved?.suggestedSearchAreas ?? []);
    setSelectedCategory(saved?.selectedCategory ?? 'all');
    setFeaturedOnly(saved?.featuredOnly ?? false);
    setFreeConsultationOnly(saved?.freeConsultationOnly ?? false);
    setSortBy(saved?.sortBy ?? 'relevance');
    const timer = window.setTimeout(() => {
      document.getElementById('search')?.scrollIntoView({ block: 'start' });
    }, 100);
    return () => window.clearTimeout(timer);
  }, [location.key, location.hash, location.state]);

  const [showAllCategories, setShowAllCategories] =
    useState(false);

  useEffect(() => {
    let active = true;

    const loadFirms = async () => {
      setLoading(true);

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

      if (!active) return;

      if (placementResult.error) {
        console.error(
          "Unable to verify commercial homepage placements:",
          placementResult.error
        );
        setPaidPlacements(null);
      } else {
        setPaidPlacements(
          (placementResult.data ?? []) as PaidPlacement[]
        );
      }

      if (error) {
        console.error(
          'Failed to load firms:',
          error
        );
      }

      const internalQaNames = new Set([
        'epbl onboarding qa october 2026',
        'epbl fresh onboarding qa',
      ]);
      setFirms(
        (data ?? []).filter(
          (firm) =>
            !internalQaNames.has(
              String(firm.name ?? '').trim().toLowerCase()
            )
        )
      );
      setLoading(false);
    };

    void loadFirms();

    return () => {
      active = false;
    };
  }, []);

  const scrollToSearch = () => {
    window.setTimeout(() => {
      document
        .getElementById('search')
        ?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
    }, 50);
  };

  const homepageCategories = useMemo(
    () =>
      HOMEPAGE_CATEGORY_SLUGS.map(
        (slug) =>
          categories.find(
            (category) =>
              category.slug === slug
          )
      ).filter(
        (
          category
        ): category is (typeof categories)[number] =>
          Boolean(category)
      ),
    []
  );

  const displayedCategories = (
    showAllCategories ? categories.slice().sort((a, b) => a.title.localeCompare(b.title)) : homepageCategories
  ).slice();

  const handleSearch = (
    query: string
  ) => {
    const cleanQuery = query.trim();
    const matchedCategory = resolveDirectoryArea(cleanQuery);
    const matchesName = cleanQuery && firms.some(firm => scoreDirectoryText(firm, cleanQuery) >= 140);
    const suggestions = matchedCategory || matchesName ? [] : suggestPracticeAreas(cleanQuery);
    const category = matchedCategory?.slug ?? suggestions[0] ?? 'all';
    setSuggestedSearchAreas(suggestions);
    setSelectedCategory(category);
    setSearchQuery(category === 'all' ? cleanQuery : '');
    setSearchInput(category === 'all' ? cleanQuery : getPracticeAreaTitle(category));
    setFeaturedOnly(false);
    setSortBy('relevance');
    scrollToSearch();
  };

  const handleCategoryClick = (
    slug: string
  ) => {
    setSuggestedSearchAreas([]);
    setSelectedCategory(slug);
    setSearchQuery('');
    setSearchInput(slug === 'all' ? '' : getPracticeAreaTitle(slug));
    setFeaturedOnly(false);
    scrollToSearch();
  };

  // Filters refine an existing free-text search rather than silently replacing it.
  const handleFilterCategoryChange = (slug: string) => {
    if (!suggestedSearchAreas.includes(slug)) setSuggestedSearchAreas([]);
    setSelectedCategory(slug);
    if (!searchQuery) setSearchInput(slug === 'all' ? '' : getPracticeAreaTitle(slug));
  };

  const clearSearch = () => {
    setSuggestedSearchAreas([]);
    setSelectedCategory('all');
    setSearchQuery('');
    setSearchInput('');
    setFeaturedOnly(false);
    setFreeConsultationOnly(false);
    setSortBy('relevance');
  };

  const paidPlacementsByFirm = useMemo(
    () => new Map(
      (paidPlacements ?? []).map(
        (placement) => [placement.firm_id, placement]
      )
    ),
    [paidPlacements]
  );

  const purchasedExclusiveMarkets = useMemo(
    () => new Set(
      (paidPlacements ?? [])
        .filter(
          (placement) =>
            placement.plan_key === "category-exclusive"
        )
        .map((placement) => placement.legal_market)
    ),
    [paidPlacements]
  );

  const matchedFirms = useMemo(() => firms.flatMap((firm) => {
    const categoryScore = scoreDirectoryCategory(firm, selectedCategory);
    const textScore = scoreDirectoryText(firm, searchQuery);

    const selectedMarket =
      getMarketByKey(selectedCategory) ??
      getMarketForPracticeArea(selectedCategory);

    const placement = paidPlacementsByFirm.get(firm.id);
    const rules = getPlanRules(getFirmPlanKey(firm));

    const promotionCategory = getFeaturedCategory(firm);

    const promotionalMarket =
      getMarketByKey(promotionCategory) ??
      getMarketByName(promotionCategory) ??
      getMarketForPracticeArea(promotionCategory) ??
      getMarketForPracticeArea(
        getLocalExclusiveShowcase(firm.id)?.exclusivePracticeArea
      ) ??
      getMarketByName(firm.primary_category ?? firm.category) ??
      getMarketForPracticeArea(firm.primary_category ?? firm.category);

    const broadDirectory =
      selectedCategory === "all" && !searchQuery;

    const outsidePurchasedMarket =
      Boolean(placement) &&
      !broadDirectory &&
      placement?.legal_market !== selectedMarket?.key;

    const competingPromotion =
      !placement &&
      Boolean(
        (selectedMarket &&
          purchasedExclusiveMarkets.has(selectedMarket.key)) ||
        (promotionalMarket &&
          purchasedExclusiveMarkets.has(promotionalMarket.key))
      );

    const hasPremiumPresentation =
      rules.featuredPlacement ||
      rules.categoryOwner ||
      Boolean(firm.is_featured || firm.featured || firm.is_exclusive);

    const suppressPremium =
      hasPremiumPresentation &&
      (
        paidPlacements === null ||
        outsidePurchasedMarket ||
        competingPromotion
      );

    const displayedFirm = suppressPremium
      ? ({
          ...firm,
          plan: "free",
          plan_key: "free",
          is_featured: false,
          featured: false,
          is_exclusive: false,
          exclusive: false,
        } as Firm)
      : firm;

    const matchesFeatured =
      !featuredOnly ||
      Boolean(displayedFirm.is_featured || displayedFirm.featured) ||
      getPlanRules(getFirmPlanKey(displayedFirm)).featuredPlacement;

    if (
      !categoryScore ||
      !textScore ||
      !matchesFeatured ||
      (freeConsultationOnly && firm.consultation_free !== true)
    ) return [];

    return [{
      firm: displayedFirm,
      score: categoryScore + textScore,
    }];
  }), [
    firms,
    searchQuery,
    selectedCategory,
    featuredOnly,
    freeConsultationOnly,
    paidPlacements,
    paidPlacementsByFirm,
    purchasedExclusiveMarkets,
  ]);

  const sortedFirms = useMemo(() => {
    const sorted = matchedFirms.map(({ firm }) => firm);
    const scores = new Map(matchedFirms.map(({ firm, score }) => [firm.id, score]));

    if (sortBy === 'name') {
      sorted.sort((a, b) =>
        String(a.name ?? '').localeCompare(
          String(b.name ?? '')
        )
      );
    }

    if (sortBy === 'newest') {
      sorted.sort((a, b) => {
        const aDate = new Date(
          (
            a as Firm & {
              created_at?: string;
            }
          ).created_at ?? 0
        ).getTime();

        const bDate = new Date(
          (
            b as Firm & {
              created_at?: string;
            }
          ).created_at ?? 0
        ).getTime();

        return bDate - aDate;
      });
    }

    if (sortBy === 'relevance') {
      sorted.sort((a, b) => {
        const matchDifference = (scores.get(b.id) ?? 0) - (scores.get(a.id) ?? 0);
        if (matchDifference !== 0) return matchDifference;

        const rankDifference =
          getFirmRank(b) -
          getFirmRank(a);

        if (rankDifference !== 0) {
          return rankDifference;
        }

        const aCreatedAt = new Date(
          (a as RankedFirm).created_at ?? 0
        ).getTime();

        const bCreatedAt = new Date(
          (b as RankedFirm).created_at ?? 0
        ).getTime();

        return bCreatedAt - aCreatedAt;
      });
    }

    return sorted;
  }, [matchedFirms, sortBy]);

  const homepageExclusiveFirms = useMemo(() => {
    if (paidPlacements === null) return [];

    const homepageGoldIds = [
      CESAR_ORNELAS_DEMO_FIRM_ID,
      LABINOTI_DEMO_FIRM_ID,
      LOZANO_MEZA_DEMO_FIRM_ID,
      SCHERR_LEGATE_DEMO_FIRM_ID,
      CARTER_DEMO_FIRM_ID,
    ];

    const purchased = firms.flatMap(
      (firm): CommercialHomepageFirm[] => {
        const placement = paidPlacementsByFirm.get(firm.id);

        if (placement?.plan_key !== "category-exclusive") {
          return [];
        }

        return [{
          ...firm,
          paidPlacementMarket: placement.legal_market,
        }];
      }
    ).sort((a, b) =>
      String(a.name ?? "").localeCompare(String(b.name ?? ""))
    );

    const promotional = homepageGoldIds
      .map((id) => firms.find((firm) =>
        firm.id === id &&
        getPlanRules(getFirmPlanKey(firm)).categoryOwner
      ))
      .filter((firm): firm is Firm => firm !== undefined)
      .filter((firm) => {
        if (paidPlacementsByFirm.has(firm.id)) return false;

        const category = getFeaturedCategory(firm);

        const market =
          getMarketByName(category) ??
          getMarketForPracticeArea(category) ??
          getMarketForPracticeArea(
            getLocalExclusiveShowcase(firm.id)?.exclusivePracticeArea
          ) ??
          getMarketByName(firm.primary_category ?? firm.category) ??
          getMarketForPracticeArea(firm.primary_category ?? firm.category);

        return !market ||
          !purchasedExclusiveMarkets.has(market.key);
      });

    const rotate = (items: Firm[]): Firm[] => {
      if (items.length <= 1) return items;
      const offset = exclusiveVisitOffset % items.length;
      return [...items.slice(offset), ...items.slice(0, offset)];
    };

    return [
      ...rotate(purchased),
      ...rotate(promotional).slice(
        0,
        Math.max(0, 5 - purchased.length)
      ),
    ];
  }, [
    firms,
    paidPlacements,
    paidPlacementsByFirm,
    purchasedExclusiveMarkets,
    exclusiveVisitOffset,
  ]);

  const homepageFeaturedFirms = useMemo(() => {
    if (paidPlacements === null) return [];

    const eligible = firms.flatMap(
      (firm): CommercialHomepageFirm[] => {
        const placement = paidPlacementsByFirm.get(firm.id);

        if (placement) {
          return placement.plan_key === "category-featured"
            ? [{
                ...firm,
                paidPlacementMarket: placement.legal_market,
              }]
            : [];
        }

        const rules = getPlanRules(getFirmPlanKey(firm));

        if (!rules.featuredPlacement || rules.categoryOwner) {
          return [];
        }

        const category = getFeaturedCategory(firm);

        const market =
          getMarketByName(category) ??
          getMarketForPracticeArea(category) ??
          getMarketForPracticeArea(
            getLocalExclusiveShowcase(firm.id)?.exclusivePracticeArea
          ) ??
          getMarketByName(firm.primary_category ?? firm.category) ??
          getMarketForPracticeArea(firm.primary_category ?? firm.category);

        if (
          market &&
          purchasedExclusiveMarkets.has(market.key)
        ) {
          return [];
        }

        return [firm];
      }
    );

    return rotateFeaturedFirms(
      eligible.sort((a, b) =>
        String(a.name ?? "").localeCompare(String(b.name ?? ""))
      )
    );
  }, [
    firms,
    paidPlacements,
    paidPlacementsByFirm,
    purchasedExclusiveMarkets,
  ]);


  const canRotateFeatured = homepageFeaturedFirms.length > 3;
  const visibleFeaturedFirms = useMemo(() => {
    const count = homepageFeaturedFirms.length;
    if (count <= 3) return homepageFeaturedFirms;
    const start = featuredStartIndex % count;
    return Array.from({ length: 3 }, (_, index) =>
      homepageFeaturedFirms[(start + index) % count]
    );
  }, [homepageFeaturedFirms, featuredStartIndex]);

  useEffect(() => {
    if (!canRotateFeatured || featuredPaused) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) {
        setFeaturedStartIndex((index) =>
          (index + 1) % homepageFeaturedFirms.length
        );
      }
    }, 5000);
    return () => window.clearInterval(timer);
  }, [canRotateFeatured, featuredPaused, homepageFeaturedFirms.length]);

  const stepFeaturedFirms = (direction: number) => {
    if (!canRotateFeatured) return;
    setFeaturedStartIndex((index) =>
      (index + direction + homepageFeaturedFirms.length) % homepageFeaturedFirms.length
    );
  };

  const selectedCategoryTitle =
    selectedCategory === 'all'
      ? null
      : getPracticeAreaTitle(
          selectedCategory
        );

  const selectedAttributionPracticeArea =
    selectedCategory === 'all'
      ? undefined
      : getPracticeAreaByValue(selectedCategory);

  const selectedAttributionMarket =
    selectedCategory === 'all'
      ? undefined
      : getMarketForPracticeArea(selectedCategory);

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <Hero onSearch={handleSearch} searchValue={searchInput} onSearchValueChange={setSearchInput} />
      {/* Premium homepage placements */}
      <section className="bg-[#061A2C] px-4 pb-3 pt-2 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1500px]">
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-[#D4A62A]" />
            </div>
          ) : (
            <>
              <div className="rounded-2xl border-2 border-[#F5B800] bg-[#071D2F]/75 px-3 pb-3 pt-1 shadow-[0_0_20px_rgba(245,184,0,0.28)] sm:px-4">
                <div className="mb-2 flex items-center justify-center gap-4">
                  <div className="hidden h-px max-w-28 flex-1 bg-gradient-to-r from-transparent to-[#D4A62A] sm:block" />
                  <div className="flex items-center gap-2">
                    <Crown className="h-7 w-7 fill-[#F5B800] text-[#F5B800]" />
                    <h2 className="font-serif text-xl font-black uppercase tracking-wide text-[#F5B800] sm:text-2xl">
                      Gold Law Firms
                    </h2>
                  </div>
                  <div className="hidden h-px max-w-28 flex-1 bg-gradient-to-l from-transparent to-[#D4A62A] sm:block" />
                </div>

                <p className="mb-7 text-center text-xs text-slate-300">Gold and Silver designations reflect advertising placements, not legal ability or professional rankings.</p>
                <div className="grid gap-x-2.5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                  {homepageExclusiveFirms.map((firm) => {
                    const category = getFeaturedCategory(firm);
                    const logo = getHomepageFirmLogo(firm);
                    const location = getHomepageFirmLocation(firm);

                    return (
                      <article
                        key={firm.id}
                        className="group relative flex min-h-[285px] flex-col overflow-visible rounded-xl border-[3px] border-[#FFD21F] bg-[#FFFDF8] px-4 pb-4 pt-8 text-[#071D2F] shadow-[0_0_14px_rgba(255,210,31,0.55),0_10px_28px_rgba(0,0,0,0.24)] transition hover:-translate-y-1 hover:shadow-[0_0_20px_rgba(255,210,31,0.72),0_14px_34px_rgba(0,0,0,0.28)]"
                      >
                        <span className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 rounded-md border border-[#FFD45A] bg-gradient-to-r from-[#E0AB26] via-[#F5B800] to-[#FFD45A] px-4 py-1.5 text-[10px] font-black uppercase tracking-wider text-[#061A2C] shadow-[0_0_12px_rgba(245,184,0,0.55)]">
                          <Crown className="h-5 w-5 fill-current" aria-label="Gold advertising placement" />
                        </span>

                        <div className="flex h-20 items-center justify-center">
                          {logo ? (
                            <img
                              src={logo}
                              alt={`${firm.name} logo`}
                              className="max-h-16 max-w-[90%] object-contain"
                            />
                          ) : (
                            <div className="flex h-20 w-20 items-center justify-center rounded-xl border-2 border-[#D4A62A] bg-[#071D2F] text-2xl font-black text-white">
                              {getHomepageFirmInitials(firm)}
                            </div>
                          )}
                        </div>

                        <div className="mt-2 flex flex-1 flex-col text-center">
                          <h3 className="line-clamp-2 min-h-[48px] font-serif text-[17px] font-black uppercase leading-6 text-[#071D2F]">
                            {firm.name}
                          </h3>

                          <p className="mt-3 flex min-h-[44px] items-center justify-center gap-2 text-center text-sm font-black uppercase leading-snug tracking-normal text-[#9A6413]">
                            <Scale className="h-4 w-4 shrink-0" />
                            <span className="line-clamp-2">{category}</span>
                          </p>

                          <p className="mt-3 flex items-center justify-center gap-1.5 text-sm text-slate-700">
                            <MapPin className="h-4 w-4" />
                            {location}
                          </p>

                          <button
                            type="button"
                            onClick={() => navigate(`/firm/${firm.id}`, { state: { fromHome: true } })}
                            className="mt-auto inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border-2 border-[#E6B319] bg-white font-black text-[#071D2F] transition hover:bg-[#FFF6D9]"
                          >
                            View Profile
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>

              <div
                className="mt-1.5 rounded-2xl border border-[#1FA8A1]/35 bg-[#071D2F]/60 px-3 pb-3 pt-1 sm:px-4"
                onMouseEnter={() => setFeaturedPaused(true)}
                onMouseLeave={() => setFeaturedPaused(false)}
                onFocusCapture={() => setFeaturedPaused(true)}
                onBlurCapture={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                    setFeaturedPaused(false);
                  }
                }}
              >
                <div className="relative mb-2 flex min-h-10 items-center justify-center">
                  <div className="flex items-center gap-2">
                    <Award className="h-6 w-6 fill-[#CBD5E1] text-[#CBD5E1]" />
                    <h2 className="text-lg font-black uppercase tracking-wide text-[#CBD5E1] sm:text-xl">
                      Silver Law Firms
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSuggestedSearchAreas([]);
                      setSelectedCategory('all');
                      setSearchQuery('');
                      setSearchInput('');
                      setFeaturedOnly(true);
                      scrollToSearch();
                    }}
                    className="hidden rounded-lg border border-[#42C6BE]/45 px-3 py-1.5 text-[11px] font-bold text-[#5DE0D7] transition hover:bg-[#1FA8A1]/10 sm:absolute sm:right-0 sm:block"
                  >
                    View All Silver Firms →
                  </button>
                </div>

                <div className="grid grid-cols-[40px_minmax(0,1fr)_40px] items-center gap-2 lg:grid-cols-[42px_1fr_42px]">
                  <button
                    type="button"
                    aria-label="Previous featured firms"
                    onClick={() => stepFeaturedFirms(-1)}
                    disabled={!canRotateFeatured}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D4A62A] text-[#D4A62A] transition hover:bg-[#D4A62A]/15 disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>

                  <div className="grid gap-3 lg:grid-cols-[repeat(3,minmax(0,390px))] lg:justify-between">
                    {visibleFeaturedFirms.map((firm) => {
                      const category = getFeaturedCategory(firm);
                      const logo = getHomepageFirmLogo(firm);
                      const location = getHomepageFirmLocation(firm);
                      const homepageFirm = firm as HomepageFirm;

                      return (
                        <article
                          key={firm.id}
                          className="group relative grid min-h-[108px] w-full grid-cols-[84px_1fr] overflow-hidden rounded-xl border border-[#1FA8A1]/45 bg-white text-[#071D2F] shadow-md transition hover:-translate-y-0.5"
                        >
                          <div className="relative flex items-center justify-center bg-gradient-to-br from-[#176B78] to-[#1FA8A1] p-3">
                            <span className="absolute left-2 top-2 rounded bg-gradient-to-r from-slate-300 via-slate-100 to-slate-300 px-2 py-0.5 text-[9px] font-black uppercase tracking-wide text-slate-900">
                              <Award className="h-4 w-4 fill-current" aria-label="Silver advertising placement" />
                            </span>

                            {logo ? (
                              <img
                                src={logo}
                                alt={`${firm.name} logo`}
                                className="mt-3 max-h-16 max-w-full object-contain"
                              />
                            ) : (
                              <div className="mt-3 flex h-14 w-14 items-center justify-center rounded-lg border border-white/40 bg-white/10 text-lg font-black text-white">
                                {getHomepageFirmInitials(firm)}
                              </div>
                            )}
                          </div>

                          <div className="flex min-w-0 flex-col p-3">
                            <h3 className="line-clamp-1 text-base font-black">
                              {firm.name}
                            </h3>

                            <p className="mt-1 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wide text-[#168C8B]">
                              <Scale className="h-3.5 w-3.5 shrink-0" />
                              <span className="line-clamp-1">{category}</span>
                            </p>

                            <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600">
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3.5 w-3.5" />
                                {location}
                              </span>
                              {homepageFirm.phone && (
                                <span className="flex items-center gap-1">
                                  <Phone className="h-3.5 w-3.5" />
                                  {homepageFirm.phone}
                                </span>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => navigate(`/firm/${firm.id}`, { state: { fromHome: true } })}
                              className="mt-auto self-end text-[11px] font-bold text-[#168C8B] transition hover:text-[#0F5D66]"
                            >
                              View Profile →
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    aria-label="Next featured firms"
                    onClick={() => stepFeaturedFirms(1)}
                    disabled={!canRotateFeatured}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D4A62A] text-[#D4A62A] transition hover:bg-[#D4A62A]/15 disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Consumer legal issue intake */}
      <section className="bg-[#061A2C] px-4 pb-5 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1500px]">
          <LeadCaptureForm
            practiceArea="General Legal Inquiry"
            title="Tell Us What Legal Help You Need"
            description="Tell us what you're facing and we'll use your request to identify relevant legal options available through El Paso's Best Lawyers. You can also browse and compare local law firms yourself."
            variant="homepage"
            phoneOptional
            onBrowsePracticeArea={(slug) => {
              setFreeConsultationOnly(false);
              setSortBy('relevance');
              handleCategoryClick(slug);
            }}
          />
        </div>
      </section>

      {/* Practice areas */}
      <section
        id="categories"
        className="bg-gray-50 py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-10 max-w-3xl text-center">
            <p className="mb-2 text-sm font-bold uppercase tracking-widest text-[#C99A2E]">
              Legal Services
            </p>

            <h2 className="text-3xl font-bold text-[#0F2A43]">
              Explore Legal Services in El Paso
            </h2>

            <p className="mt-3 text-gray-600">
              Choose a legal category to
              find El Paso firms handling
              that type of matter.
            </p>
          </div>

          <div
            id="legal-services-grid"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            {displayedCategories.map(
              (category) => {
                const Icon =
                  CATEGORY_ICONS[
                    category.slug
                  ] ?? Scale;

                return (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() =>
                      handleCategoryClick(
                        category.slug
                      )
                    }
                    className="group flex min-h-36 flex-col items-center justify-center rounded-2xl border bg-white p-6 text-center shadow-sm transition hover:-translate-y-1 hover:border-[#D4A62A] hover:shadow-lg"
                  >
                    <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0F2A43] text-[#F5B800] shadow-sm transition group-hover:scale-105">
                      <Icon className="h-7 w-7" />
                    </span>

                    <span className="font-bold text-[#0F2A43]">
                      {category.slug === 'landlord-tenant' ? 'Landlord-Tenant' : category.title}
                    </span>
                  </button>
                );
              }
            )}
            {showAllCategories && (
              <Link
                to="/el-paso-sex-discrimination-lawyers"
                className="group flex min-h-36 flex-col items-center justify-center rounded-2xl border bg-white p-6 text-center shadow-sm transition hover:-translate-y-1 hover:border-[#D4A62A] hover:shadow-lg"
              >
                <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0F2A43] text-[#F5B800] shadow-sm transition group-hover:scale-105">
                  <Scale className="h-7 w-7" />
                </span>
                <span className="font-bold text-[#0F2A43]">
                  Sex Discrimination
                </span>
              </Link>
            )}
          </div>

          {!showAllCategories && (
            <p className="mt-5 text-center text-sm text-gray-600">
              Looking for a specific legal issue?{' '}
              <Link
                to="/el-paso-sex-discrimination-lawyers"
                className="font-semibold text-[#0F2A43] underline underline-offset-4 hover:text-[#B88900]"
              >
                Sex Discrimination
              </Link>
            </p>
          )}
          <div className="mt-10 flex justify-center">
            <button
              type="button"
              aria-expanded={showAllCategories}
              aria-controls="legal-services-grid"
              onClick={() =>
                setShowAllCategories(
                  (current) => !current
                )
              }
              className="inline-flex items-center gap-2 rounded-lg border border-[#0F2A43]/20 bg-white px-6 py-3 font-semibold text-[#0F2A43] shadow-sm transition hover:bg-[#0F2A43] hover:text-white"
            >
              {showAllCategories ? (
                <>
                  Show Main Categories
                  <ChevronUp className="h-5 w-5" />
                </>
              ) : (
                <>
                  View All Practice Areas
                  <ChevronDown className="h-5 w-5" />
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      <SeoPracticeAreaLinks />

      {/* Search listings */}
      <section
        id="search"
        className="scroll-mt-20 bg-white py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-[#0F2A43]">
              Find Lawyers
            </h2>

            <p className="mt-2 text-gray-600">
              {loading ? 'Loading El Paso law firms…' : `${sortedFirms.length} ${sortedFirms.length === 1 ? 'firm' : 'firms'} found${selectedCategoryTitle ? ` for ${selectedCategoryTitle}` : ''}${searchQuery ? `${selectedCategoryTitle ? ' matching' : ' for'} “${searchQuery}”` : ''}${featuredOnly ? ' · Featured firms only' : ''}${freeConsultationOnly ? ' · Free initial consultations' : ''}.`}
            </p>
            <p className="mt-1 text-sm text-gray-500">Relevance uses matching practice areas and profile information. Paid placement may break ties between equally matched firms; it does not establish legal ability.</p>
            {suggestedSearchAreas.length > 0 && (
              <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50 p-4">
                <h3 className="font-semibold text-[#0F2A43]">Explore related practice areas</h3>
                <p className="mt-1 text-sm text-gray-700">Based on your search, these areas may be relevant. Choose a category to compare law firms. This is not legal advice.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {suggestedSearchAreas.map(slug => (
                    <button key={slug} type="button" aria-pressed={selectedCategory === slug}
                      onClick={() => handleFilterCategoryChange(slug)}
                      className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${selectedCategory === slug ? 'border-[#0F2A43] bg-[#0F2A43] text-white' : 'border-teal-300 bg-white text-[#0F2A43] hover:bg-teal-100'}`}>
                      {getPracticeAreaTitle(slug)}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {(selectedCategory !== 'all' || searchQuery || featuredOnly || freeConsultationOnly || sortBy !== 'relevance') && (
              <button type="button" onClick={clearSearch} className="mt-3 text-sm font-semibold text-[#1FA8A1] hover:underline">Clear filters and search</button>
            )}
          </div>

          <div className="grid gap-6 lg:grid-cols-4">
            <div className="lg:col-span-1">
              <SearchFilters
                selectedCategory={
                  selectedCategory
                }
                onCategoryChange={handleFilterCategoryChange}
                featuredOnly={featuredOnly}
                onFeaturedChange={
                  setFeaturedOnly
                }
                freeConsultationOnly={freeConsultationOnly}
                onFreeConsultationChange={setFreeConsultationOnly}
                sortBy={sortBy}
                onSortChange={setSortBy}
              />
            </div>

            <div className="lg:col-span-3">
              {loading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-[#1FA8A1]" />
                </div>
              ) : sortedFirms.length ===
                0 ? (
                <div className="rounded-2xl border border-dashed bg-gray-50 py-12 text-center text-gray-500">
                  <p className="font-medium">
                    No matching firms were
                    found.
                  </p>

                  <button
                    type="button"
                    onClick={clearSearch}
                    className="mt-3 font-semibold text-[#1FA8A1] hover:underline"
                  >
                    Clear filters
                  </button>
                </div>
              ) : (
                <div className="grid gap-6 md:grid-cols-2">
                  {sortedFirms.map((firm) => (
                    <FirmCard
                      key={firm.id}
                      firm={firm}
                      attributionMarket={selectedAttributionMarket?.key}
                      attributionSpecialty={selectedAttributionPracticeArea?.slug}
                      onClick={() =>
                        navigate(`/firm/${firm.id}`, {
                          state: {
                            directoryReturn: { searchQuery, searchInput, selectedCategory, featuredOnly, freeConsultationOnly, sortBy, suggestedSearchAreas },
                            attribution: {
                              market: selectedAttributionMarket?.key,
                              specialty: selectedAttributionPracticeArea?.slug,
                            },
                          },
                        })
                      }
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-gradient-to-br from-[#0F2A43] to-[#1FA8A1] py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-12 text-center text-3xl font-bold">
            How It Works
          </h2>

          <div className="grid gap-8 md:grid-cols-4">
            <div className="text-center">
              <Scale className="mx-auto mb-4 h-12 w-12 text-[#F5B800]" />
              <h3 className="mb-2 font-bold">
                Search
              </h3>
              <p className="text-sm opacity-90">
                Browse by name or practice
                area
              </p>
            </div>

            <div className="text-center">
              <Users className="mx-auto mb-4 h-12 w-12 text-[#F5B800]" />
              <h3 className="mb-2 font-bold">
                Compare
              </h3>
              <p className="text-sm opacity-90">
                Compare profiles, practice areas and firm information
              </p>
            </div>

            <div className="text-center">
              <Shield className="mx-auto mb-4 h-12 w-12 text-[#F5B800]" />
              <h3 className="mb-2 font-bold">
                Connect
              </h3>
              <p className="text-sm opacity-90">
                Contact attorneys directly
              </p>
            </div>

            <div className="text-center">
              <Award className="mx-auto mb-4 h-12 w-12 text-[#F5B800]" />
              <h3 className="mb-2 font-bold">
                Get Help
              </h3>
              <p className="text-sm opacity-90">
                Find counsel for your legal
                matter
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Resources */}
      <section
        id="resources"
        className="bg-white py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-4 text-center text-3xl font-bold text-[#0F2A43]">
            Texas Law Resources
          </h2>

          <p className="mx-auto mb-8 max-w-2xl text-center text-gray-600">
            Plain-English guides to Texas
            law, written for El Paso
            residents.
          </p>

          <div className="grid gap-6 md:grid-cols-2">
            {articles.slice(0, 6).map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
          <div className="mt-8 text-center">
            <a href="/guides" className="inline-flex items-center rounded-lg bg-[#0F2A43] px-6 py-3 font-bold text-white transition hover:bg-[#163b5d]">Browse All Texas Law Guides</a>
            <a href="/community-legal-resources" className="mt-3 inline-flex items-center rounded-lg border-2 border-[#0F2A43] px-6 py-3 font-bold text-[#0F2A43] transition hover:bg-slate-100 sm:ml-3 sm:mt-0">Community Legal Resources</a>
          </div>
        </div>
      </section>

      {/* Community Legal Resources feature */}
      <section id="community-resources-feature" className="border-y border-slate-200 bg-slate-50 py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-9 shadow-sm sm:px-10 sm:py-12">
            <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
              <div className="max-w-2xl">
                <div className="mb-4 flex items-center gap-3 text-sm font-bold uppercase tracking-wider text-teal-700">
                  <HeartHandshake className="h-6 w-6" aria-hidden="true" />
                  Free Community Resource
                </div>
                <h2 className="text-3xl font-bold tracking-tight text-[#0F2A43] sm:text-4xl">
                  Need Legal Help Beyond Hiring an Attorney?
                </h2>
                <p className="mt-4 text-base leading-7 text-slate-600">
                  Explore El Paso legal aid organizations, immigration assistance, court resources, mediation services, and community support. Browse free public information and find official service providers in one place.
                </p>
                <p className="mt-3 text-sm text-slate-500">
                  Independent informational directory. Listings do not imply partnerships or endorsements.
                </p>
              </div>
              <div className="shrink-0">
                <Link to="/community-legal-resources" className="inline-flex items-center justify-center rounded-lg bg-[#0F2A43] px-7 py-4 text-center font-bold text-white transition hover:bg-[#163b5d]">
                  Explore Community Legal Resources
                </Link>
                <Link to="/support-and-recovery" className="mt-3 inline-flex w-full items-center justify-center rounded-lg border-2 border-[#0F2A43] px-7 py-3 text-center font-bold text-[#0F2A43] hover:bg-slate-100">Support &amp; Recovery Network</Link>
              </div>
            </div>
          </div>
        </div>
      </section>
      {/* Disclaimers */}
      <section
        id="disclaimers"
        className="bg-gray-50 py-16"
      >
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-8 text-center text-3xl font-bold text-[#0F2A43]">
            Legal Disclaimers
          </h2>

          <div className="space-y-6 text-gray-700">
            <div>
              <h3 className="mb-2 font-bold">
                No Legal Advice
              </h3>
              <p>
                Information on this site is
                for general informational
                purposes only and is not
                legal advice.
              </p>
            </div>

            <div>
              <h3 className="mb-2 font-bold">
                Advertising Disclosure
              </h3>
              <p>
                Some listings are paid
                advertisements. Gold and Silver
                badges indicate paid placement, not
                an assessment of legal ability.
              </p>
            </div>

            <div>
              <h3 className="mb-2 font-bold">
                Accuracy
              </h3>
              <p>
                We do not guarantee the
                completeness or accuracy
                of profiles; confirm
                details with the firm
                directly.
              </p>
            </div>

            <div>
              <h3 className="mb-2 font-bold">
                Texas-Specific
              </h3>
              <p>
                Texas law changes over
                time; consult a licensed
                Texas attorney for advice
                about your situation.
              </p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
</div>
  );
}
