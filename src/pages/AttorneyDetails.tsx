import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import PublicProfileNavigation from '../components/PublicProfileNavigation';
import {
  Building2,
  GraduationCap,
  Linkedin,
  Mail,
  MapPin,
  Phone,
  Scale,
} from 'lucide-react';

import { supabase } from '@/lib/supabase';
import { useSeo } from "../hooks/use-seo";
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

interface AttorneyRecord {
  id: string;
  firm_id: string;
  name: string;
  title: string | null;
  photo_url: string | null;
  bio: string | null;
  specialties: string[] | null;
  education: string[] | null;
  bar_admissions: string[] | null;
  email: string | null;
  phone: string | null;
  linkedin_url: string | null;
  is_active: boolean;
}

interface FirmRecord {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  website: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  zip_code: string | null;
  logo_url: string | null;
  plan: string | null;
  plan_key: string | null;
}

export default function AttorneyDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [attorney, setAttorney] =
    useState<AttorneyRecord | null>(null);
  const [firm, setFirm] =
    useState<FirmRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const loadProfile = async () => {
      if (!id) {
        setErrorMessage('Attorney profile not specified.');
        setLoading(false);
        return;
      }

      setLoading(true);
      setErrorMessage('');

      const { data: attorneyData, error: attorneyError } =
        await supabase
          .rpc('epbl_get_public_attorney', {
            p_attorney_id: id,
          })
          .maybeSingle();

      if (attorneyError) {
        console.error(attorneyError);
        setErrorMessage('This attorney profile is currently unavailable. Please try again later.');
        setLoading(false);
        return;
      }

      if (!attorneyData) {
        setErrorMessage('Attorney profile not found.');
        setLoading(false);
        return;
      }

      const loadedAttorney =
        attorneyData as AttorneyRecord;

      setAttorney(loadedAttorney);

      const { data: firmData, error: firmError } =
        await supabase
          .from('firms')
          .select(
            'id, name, phone, email, website, address, city, state, zip, zip_code, logo_url, plan, plan_key'
          )
          .eq('id', loadedAttorney.firm_id)
          .maybeSingle();

      if (firmError) {
        console.error(firmError);
      } else {
        setFirm(firmData as FirmRecord | null);
      }

      setLoading(false);
    };

    void loadProfile();
  }, [id]);

  const seoDescription =
    attorney?.bio?.trim() ||
    (attorney
      ? `${attorney.name}${firm?.name ? ` of ${firm.name}` : ""}${firm?.city ? ` in ${firm.city}` : ""}${firm?.state ? `, ${firm.state}` : ""}. View attorney profile, practice areas, contact information, education, and bar admissions.`
      : "Attorney profile information on El Paso's Best Lawyers.");

  useSeo({
    title: attorney
      ? `${attorney.name} | El Paso's Best Lawyers`
      : "Attorney Profile | El Paso's Best Lawyers",
    description: seoDescription,
    path: id ? `/attorney/${id}` : "/attorney",
    robots:
      !loading && attorney && !errorMessage
        ? "index, follow"
        : "noindex, nofollow",
    canonical:
      !loading && Boolean(attorney) && !errorMessage,
  });

  const externalUrl = (url: string) =>
    url.startsWith('http') ? url : `https://${url}`;

  const fullAddress = firm
    ? [
        firm.address,
        firm.city,
        firm.state,
        firm.zip_code || firm.zip,
      ]
        .filter(Boolean)
        .join(', ')
    : '';

  if (loading) {
    return (
      <main className="min-h-screen bg-[#F5F7FA]">
        <PublicProfileNavigation />
        <div className="mx-auto max-w-6xl px-4 py-16 text-center">
          Loading attorney profile...
        </div>
      </main>
    );
  }

  if (!attorney || errorMessage) {
    return (
      <main className="min-h-screen bg-[#F5F7FA]">
        <PublicProfileNavigation />
        <div className="mx-auto max-w-3xl px-4 py-16">
          <Card className="overflow-hidden rounded-2xl border-slate-200 shadow-sm">
            <CardContent className="p-8 text-center">
              <h1 className="mb-3 text-2xl font-bold">
                Attorney Profile Unavailable
              </h1>

              <p className="mb-6 text-gray-600">
                {errorMessage}
              </p>

              <Button onClick={() => navigate('/')}>
                Return Home
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F5F7FA]">
      <PublicProfileNavigation firmId={firm?.id ?? attorney.firm_id} />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <section className="mb-10 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg">
          <div className="bg-gradient-to-br from-[#071D2F] via-[#0F2A43] to-[#176B78] px-7 py-12 sm:px-12 sm:py-16">
            <div className="flex flex-col gap-8 sm:flex-row sm:items-center lg:gap-12">
              {attorney.photo_url ? (
                <img
                  src={attorney.photo_url}
                  alt={attorney.name}
                  className="h-56 w-44 max-w-full shrink-0 rounded-2xl border-4 border-white/80 object-cover object-top shadow-xl sm:h-72 sm:w-56"
                />
              ) : (
                <div className="flex h-56 w-44 max-w-full shrink-0 items-center justify-center rounded-2xl border border-white/30 bg-white/10 font-serif text-6xl text-white sm:h-72 sm:w-56">
                  {attorney.name.charAt(0).toUpperCase()}
                </div>
              )}

              <div className="text-white">
                <p className="mb-4 text-xs font-semibold uppercase tracking-[0.25em] text-[#F3D68C]">
                  Meet the Attorney
                </p>
<h1 className="font-serif text-4xl font-semibold leading-tight sm:text-5xl lg:text-6xl">
                  {attorney.name}
                </h1>

                {attorney.title && (
                  <p className="mt-4 text-xl font-medium text-[#F3D68C]">
                    {attorney.title}
                  </p>
                )}

                {firm?.name && (
                  <p className="mt-5 flex items-center gap-3 text-slate-200">
                    <Building2 className="h-4 w-4" />
                    {firm.name}
                  </p>
                )}


              </div>
            </div>
          </div>

          <div className="grid gap-4 border-t border-slate-200 p-7 sm:grid-cols-2 lg:grid-cols-4">
            {attorney.phone && (
              <Button
                onClick={() =>
                  window.location.assign(
                    `tel:${attorney.phone}`
                  )
                }
              >
                <Phone className="mr-2 h-4 w-4" />
                Call
              </Button>
            )}

            {attorney.email && (
              <Button
                variant="outline"
                onClick={() =>
                  window.location.assign(
                    `mailto:${attorney.email}`
                  )
                }
              >
                <Mail className="mr-2 h-4 w-4" />
                Email
              </Button>
            )}

            {attorney.linkedin_url && (
              <Button
                variant="outline"
                onClick={() =>
                  window.open(
                    externalUrl(attorney.linkedin_url!),
                    '_blank',
                    'noopener,noreferrer'
                  )
                }
              >
                <Linkedin className="mr-2 h-4 w-4" />
                LinkedIn
              </Button>
            )}

            {firm?.website && (
              <Button
                variant="outline"
                onClick={() =>
                  window.open(
                    externalUrl(firm.website!),
                    '_blank',
                    'noopener,noreferrer'
                  )
                }
              >
                Firm Website
              </Button>
            )}
          </div>
        </section>

        <div className="grid items-start gap-8 lg:grid-cols-3">
          <div className="space-y-8 lg:col-span-2">
            <Card className="overflow-hidden rounded-2xl border-slate-200 shadow-sm">
              <CardHeader>
                <CardTitle className="font-serif text-2xl font-semibold text-[#0F2A43]">
                  About {attorney.name}
                </CardTitle>
              </CardHeader>

              <CardContent>
                <p className="whitespace-pre-line text-base leading-8 text-slate-700">
                  {attorney.bio ||
                    'A professional biography has not yet been added.'}
                </p>
              </CardContent>
            </Card>

            {!!attorney.specialties?.length && (
              <Card className="overflow-hidden rounded-2xl border-slate-200 shadow-sm">
                <CardHeader>
                  <CardTitle className="font-serif text-2xl font-semibold text-[#0F2A43]">Practice Areas</CardTitle>
                </CardHeader>

                <CardContent className="flex flex-wrap gap-2">
                  {attorney.specialties.map(
                    (specialty, index) => (
                      <Badge
                        key={`${specialty}-${index}`}
                        variant="secondary"
                      >
                        {specialty}
                      </Badge>
                    )
                  )}
                </CardContent>
              </Card>
            )}

            {!!attorney.education?.length && (
              <Card className="overflow-hidden rounded-2xl border-slate-200 shadow-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3 font-serif text-2xl font-semibold text-[#0F2A43]">
                    <GraduationCap className="h-5 w-5" />
                    Education
                  </CardTitle>
                </CardHeader>

                <CardContent>
                  <ul className="space-y-3">
                    {attorney.education.map(
                      (item, index) => (
                        <li
                          key={`${item}-${index}`}
                          className="border-b pb-3 last:border-0"
                        >
                          {item}
                        </li>
                      )
                    )}
                  </ul>
                </CardContent>
              </Card>
            )}

            {!!attorney.bar_admissions?.length && (
              <Card className="overflow-hidden rounded-2xl border-slate-200 shadow-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3 font-serif text-2xl font-semibold text-[#0F2A43]">
                    <Scale className="h-5 w-5" />
                    Bar Admissions
                  </CardTitle>
                </CardHeader>

                <CardContent>
                  <ul className="space-y-3">
                    {attorney.bar_admissions.map(
                      (item, index) => (
                        <li
                          key={`${item}-${index}`}
                          className="border-b pb-3 last:border-0"
                        >
                          {item}
                        </li>
                      )
                    )}
                  </ul>
                </CardContent>
              </Card>
            )}
          </div>

          <aside>
            <Card className="overflow-hidden rounded-2xl border-slate-200 shadow-sm">
              <CardHeader>
                <CardTitle className="font-serif text-2xl font-semibold text-[#0F2A43]">Firm Information</CardTitle>
              </CardHeader>

              <CardContent className="space-y-4">
                {firm?.logo_url && (
                  <img
                    src={firm.logo_url}
                    alt={`${firm.name} logo`}
                    className="h-28 w-full rounded-xl border border-slate-100 bg-white p-3 object-contain"
                  />
                )}

                {firm?.name && (
                  <p className="font-semibold">
                    {firm.name}
                  </p>
                )}
                {firm?.id && (
                  <Button
                    type="button"
                    className="w-full bg-[#0F2A43] font-semibold text-white hover:bg-[#176B78]"
                    onClick={() => navigate(`/firm/${firm.id}`)}
                  >
                    <Building2 className="mr-2 h-4 w-4" />
                    Explore the Law Firm
                  </Button>
                )}

                {fullAddress && (
                  <p className="flex items-start gap-2 text-sm">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                    {fullAddress}
                  </p>
                )}

                {firm?.phone && (
                  <a
                    href={`tel:${firm.phone}`}
                    className="flex items-center gap-2 font-medium text-teal-700 hover:underline"
                  >
                    <Phone className="h-4 w-4" />
                    {firm.phone}
                  </a>
                )}

                {firm?.email && (
                  <a
                    href={`mailto:${firm.email}`}
                    className="flex items-center gap-2 font-medium text-teal-700 hover:underline"
                  >
                    <Mail className="h-4 w-4" />
                    {firm.email}
                  </a>
                )}
              </CardContent>
            </Card>
          </aside>
        </div>
      </div>
    </main>
  );
}
