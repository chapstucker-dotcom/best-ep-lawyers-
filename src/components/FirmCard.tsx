import { getMarketByKey as resolveAttributionMarket } from "@/data/platformModel";
import type { MouseEvent } from 'react';

import {
  Building2,
  CheckCircle2,
  Award,
  Crown,
  Globe,
  MapPin,
  Phone,
  Star,
} from 'lucide-react';

import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card } from './ui/card';

import type { Firm } from '../data/types';

import {
  getPracticeAreaTitle,
} from '../data/categories';

import { trackEvent } from '@/services/analyticsService';
import { getPlanRules } from '@/config/planRules';

interface FirmCardProps {
  firm: Firm;
  onClick: () => void;
  hideFeaturedBadge?: boolean;
  showcasePlacement?: "gold" | "silver";
  hideCategoryOwnerBadge?: boolean;
  attributionMarket?: string;
  attributionSpecialty?: string;
}

type PublicFirm = Firm & {
  logo?: string | null;
  logo_url?: string | null;
  description?: string | null;
  blurb?: string | null;
  specialties?: string[] | null;
  categories?: string[] | null;
  is_featured?: boolean | null;
  featured?: boolean | null;
  is_verified?: boolean | null;
  plan?: string | null;
};

export default function FirmCard({
  firm,
  onClick,
  hideFeaturedBadge = false,
  showcasePlacement,
  hideCategoryOwnerBadge = false,
  attributionMarket,
  attributionSpecialty,
}: FirmCardProps) {
  const publicFirm = firm as PublicFirm;

  const logo =
    publicFirm.logo_url ||
    publicFirm.logo ||
    '';

  const description =
    publicFirm.description?.trim() ||
    publicFirm.blurb?.trim() ||
    'View this firm’s profile, attorneys, practice areas, and contact information.';

  const rawPracticeAreas =
    publicFirm.specialties?.length
      ? publicFirm.specialties
      : publicFirm.categories ?? [];

  const practiceAreas = Array.from(
    new Set(
      rawPracticeAreas
        .map((value) =>
          getPracticeAreaTitle(
            String(value)
          )
        )
        .filter(Boolean)
    )
  );

  const currentPracticeArea = attributionSpecialty ? getPracticeAreaTitle(attributionSpecialty) : '';

  const displayedPracticeAreas = currentPracticeArea ? [currentPracticeArea, ...practiceAreas.filter((practiceArea) => practiceArea !== currentPracticeArea)] : practiceAreas;

  const isFeatured =
    Boolean(publicFirm.is_featured) ||
    Boolean(publicFirm.featured);

  const isVerified =
    Boolean(publicFirm.is_verified);

  const planName =
    publicFirm.plan?.trim() || '';

  const planRules = getPlanRules(planName);
  const isCategoryOwner = planRules.categoryOwner;
  const isPremiumFeatured =
    planRules.featuredPlacement && !isCategoryOwner;
  const isExpert = planRules.id === 'expert';

  const showGoldBadge =
    !hideCategoryOwnerBadge &&
    (showcasePlacement
      ? showcasePlacement === "gold"
      : isCategoryOwner);

  const showSilverBadge =
    !hideFeaturedBadge &&
    (showcasePlacement
      ? showcasePlacement === "silver"
      : !isCategoryOwner && (isPremiumFeatured || isFeatured));

  const location = [
    firm.city,
    firm.state,
  ]
    .filter(Boolean)
    .join(', ');

  const handlePhoneClick = async (
    event: MouseEvent<HTMLButtonElement>
  ) => {
    event.stopPropagation();

    if (!firm.phone) return;

    try {
      await trackEvent(
        firm.id,
        'click_phone',
        { market: resolveAttributionMarket(attributionMarket)?.key, specialty: attributionSpecialty }
      );
    } catch (error) {
      console.error(
        'Unable to track phone click:',
        error
      );
    }

    window.location.href =
      `tel:${firm.phone}`;
  };

  const handleWebsiteClick = async (
    event: MouseEvent<HTMLButtonElement>
  ) => {
    event.stopPropagation();

    if (!firm.website) return;

    try {
      await trackEvent(
        firm.id,
        'click_website',
        { market: resolveAttributionMarket(attributionMarket)?.key, specialty: attributionSpecialty }
      );
    } catch (error) {
      console.error(
        'Unable to track website click:',
        error
      );
    }

    const websiteUrl =
      /^https?:\/\//i.test(
        firm.website
      )
        ? firm.website
        : `https://${firm.website}`;

    window.open(
      websiteUrl,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleCardClick = async () => {
    try {
      await trackEvent(
        firm.id,
        'view'
      );
    } catch (error) {
      console.error(
        'Unable to track profile view:',
        error
      );
    }

    onClick();
  };

  return (
    <Card
      className="group flex h-full cursor-pointer flex-col overflow-hidden border border-gray-200 bg-white transition duration-200 hover:-translate-y-1 hover:border-[#1FA8A1]/40 hover:shadow-xl"
      onClick={() =>
        void handleCardClick()
      }
    >
      <div className="relative flex h-40 items-center justify-center overflow-hidden bg-gradient-to-br from-[#0F2A43] via-[#176B78] to-[#1FA8A1]">
        {logo ? (
          <img
            src={logo}
            alt={`${firm.name} logo`}
            className="h-full w-full object-contain p-6"
          />
        ) : (
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-white/20 bg-white/10">
            <Building2 className="h-10 w-10 text-white" />
          </div>
        )}

        <div className="absolute right-3 top-3 z-10 flex flex-wrap gap-2">
          {showGoldBadge && (
            <span
              role="img"
              aria-label="Premium advertising or promotional placement"
              className="inline-flex h-9 w-10 items-center justify-center rounded-lg border border-[#B88A2D] bg-gradient-to-br from-[#FFF0B3] via-[#D4A62A] to-[#B88720] text-[#654710] shadow-md"
            >
              <Crown className="h-6 w-6 fill-current" aria-hidden="true" />
            </span>
          )}

          {showSilverBadge && (
            <span
              role="img"
              aria-label="Featured advertising or promotional placement"
              className="inline-flex h-9 w-10 items-center justify-center rounded-lg border border-slate-400 bg-gradient-to-br from-white via-slate-200 to-slate-400 text-slate-700 shadow-md"
            >
              <Award className="h-6 w-6" aria-hidden="true" />
            </span>
          )}

          {isExpert && !showGoldBadge && !showSilverBadge && (
            <Badge className="border border-white/30 bg-white/90 text-[#0F2A43]">
              Expert
            </Badge>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-6">
        <div className="mb-3 flex items-start justify-between gap-3">
          <h3 className="text-xl font-bold leading-tight text-[#0F2A43]">
            {firm.name}
          </h3>

          {isVerified && (
            <span
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700"
              title="Verified firm"
            >
              <CheckCircle2 className="h-4 w-4" />
              Verified
            </span>
          )}
        </div>

        {publicFirm.consultation_free === true && (
          <span className="mb-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="h-3.5 w-3.5" /> Free Initial Consultation
          </span>
        )}

        <p className="mb-4 line-clamp-3 text-sm leading-6 text-gray-600">
          {description}
        </p>

        {displayedPracticeAreas.length > 0 && (
          <div className="mb-5 flex flex-wrap gap-2">
            {displayedPracticeAreas
              .slice(0, 3)
              .map((practiceArea) => (
                <Badge
                  key={practiceArea}
                  variant="secondary"
                  className="rounded-full px-3 py-1 text-xs"
                >
                  {practiceArea}
                </Badge>
              ))}

            {displayedPracticeAreas.length > 3 && (
              <Badge
                variant="outline"
                className="rounded-full px-3 py-1 text-xs"
              >
                +{displayedPracticeAreas.length - 3} more
              </Badge>
            )}
          </div>
        )}

        <div className="mb-5 space-y-3 text-sm text-gray-600">
          {firm.phone && (
            <button
              type="button"
              onClick={handlePhoneClick}
              className="flex items-center gap-2 text-left transition hover:text-[#1FA8A1]"
            >
              <Phone className="h-4 w-4 shrink-0" />
              <span>{firm.phone}</span>
            </button>
          )}

          {location && (
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0" />
              <span>{location}</span>
            </div>
          )}
        </div>

        <div className="mt-auto flex gap-2">
          <Button
            type="button"
            className="flex-1 bg-[#1FA8A1] hover:bg-[#178D87]"
            onClick={(event) => {
              event.stopPropagation();
              void handleCardClick();
            }}
          >
            View Profile
          </Button>

          {firm.website && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={handleWebsiteClick}
              aria-label={`Visit ${firm.name} website`}
              title="Visit website"
            >
              <Globe className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
