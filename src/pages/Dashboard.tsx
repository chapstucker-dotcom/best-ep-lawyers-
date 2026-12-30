import { pendingFirmEmailMatches } from "@/lib/pendingFirmIdentity";
import { Navigate } from "react-router-dom";
import {
  useEffect,
  useState,
} from "react";
import {
  useSearchParams,
} from "react-router-dom";
import {
  AlertTriangle,
} from "lucide-react";

import {
  DashboardNav,
} from "@/components/dashboard/DashboardNav";
import {
  ProfileEditor,
} from "@/components/dashboard/ProfileEditor";
import {
  Analytics,
} from "@/components/dashboard/Analytics";
import {
  Subscription,
} from "@/components/dashboard/Subscription";
import {
  AttorneyManagement,
} from "@/components/dashboard/AttorneyManagement";
import {
  ReviewManagement,
} from "@/components/dashboard/ReviewManagement";

import {
  useAuth,
} from "@/contexts/AuthContext";
import {
  useToast,
} from "@/hooks/use-toast";
import { useSeo } from "../hooks/use-seo";
import { AccountSecurity } from "@/components/dashboard/AccountSecurity";
import { FirmInquiries } from "@/components/dashboard/FirmInquiries";
import { MediaCommunity } from "@/components/dashboard/MediaCommunity";
import {
  supabase,
  isSupabaseConfigured,
} from "@/lib/supabase";
import {
  plans,
} from "@/data/plans";
import {
  getAllFirms,
  saveFirmProfile,
} from "@/services/firmService";
import {
  normalizeSelfServicePlanId,
} from "@/config/selfServicePlans";

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";

type PendingFirmProfile = {
  firmName?: string;
  contactName?: string;
  phone?: string;
  email?: string;
  practiceArea?: string;
  requestedPlan?: string;
};

const readPendingFirmProfile =
  (): PendingFirmProfile | null => {
    try {
      const raw =
        localStorage.getItem(
          "pending-firm-profile"
        );

      if (!raw) {
        return null;
      }

      return JSON.parse(
        raw
      ) as PendingFirmProfile;
    } catch (error) {
      console.error(
        "Unable to read pending firm profile:",
        error
      );

      return null;
    }
  };

function DashboardContent() {
  useSeo({
    title: "Firm Dashboard | El Paso's Best Lawyers",
    description:
      "Manage your law firm profile, attorneys, reviews, analytics, and subscription on El Paso's Best Lawyers.",
    path: "/dashboard",
    robots: "noindex, nofollow",
  });

  const [
    activeTab,
    setActiveTab,
  ] = useState("profile");

  const [
    firmId,
    setFirmId,
  ] = useState("");

  const [
    currentPlan,
    setCurrentPlan,
  ] = useState("free");

  const [
    attorneyCount,
    setAttorneyCount,
  ] = useState(0);

  const [
    isLoadingFirm,
    setIsLoadingFirm,
  ] = useState(true);

  const [
    firmLoadError,
    setFirmLoadError,
  ] = useState("");

  const {
    user,
    isConfigured,
  } = useAuth();

  const {
    toast,
  } = useToast();

  const [
    searchParams,
  ] = useSearchParams();

  useEffect(() => {
    if (
      searchParams.get(
        "success"
      ) === "true"
    ) {
      toast({
        title:
          "Payment Successful!",
        description:
          "Your subscription is now active.",
      });

      setActiveTab(
        "subscription"
      );
    } else if (searchParams.get("tab") === "inquiries") {
      setActiveTab("inquiries");
    }

    if (
      searchParams.get(
        "canceled"
      ) === "true"
    ) {
      toast({
        title:
          "Payment Canceled",
        description:
          "Your subscription was not changed.",
        variant:
          "destructive",
      });
    }
  }, [
    searchParams,
    toast,
  ]);

  useEffect(() => {
    let active = true;

    const loadFirmData =
      async () => {
        setIsLoadingFirm(true);
        setFirmLoadError("");
        setFirmId("");

        if (!user) {
          if (active) {
            setFirmLoadError(
              "No authenticated user was found."
            );

            setIsLoadingFirm(
              false
            );
          }

          return;
        }

        if (
          !isSupabaseConfigured ||
          !supabase
        ) {
          if (active) {
            setFirmLoadError(
              "Supabase is not configured."
            );

            setIsLoadingFirm(
              false
            );
          }

          return;
        }

        let {
          data,
          error,
        } = await supabase
          .from("firms")
          .select(
            "id, name, plan, plan_key, user_id"
          )
          .eq(
            "user_id",
            user.id
          )
          .limit(1)
          .maybeSingle();

        if (error) {
          console.error(
            "Firm query failed:",
            error
          );

          if (active) {
            setFirmLoadError(
              error.message
            );

            setIsLoadingFirm(
              false
            );
          }

          return;
        }

        if (!data) {
          const pending = readPendingFirmProfile();

          if (
            pending &&
            !pendingFirmEmailMatches(pending.email, user.email)
          ) {
            if (active) {
              setFirmLoadError(
                "The pending registration does not match your authenticated email. Please return to signup and use the email associated with your account, or contact EPBL support."
              );
              setIsLoadingFirm(false);
            }
            return;
          }

          const metadata =
            user.user_metadata ??
            {};

          const firmName =
            pending?.firmName?.trim() ||
            String(
              metadata.firm_name ??
              ""
            ).trim();

          const phone =
            pending?.phone?.trim() ||
            String(
              metadata.phone ??
              ""
            ).trim();

          const practiceArea =
            pending?.practiceArea?.trim() ||
            String(
              metadata.practice_area ??
              ""
            ).trim();

          const rawRequestedPlan =
            pending?.requestedPlan ||
            String(
              metadata.selected_plan ??
              ""
            ).trim();

          const requestedPlan =
            rawRequestedPlan
              ? normalizeSelfServicePlanId(
                  rawRequestedPlan
                )
              : "";



          const normalizedFirmName = firmName
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]/g, "");

          const existingListingNames = new Set([
            "davidesaucedo",
            "davidesaucedoii",
            "jmmunozlawfirm",
            "jmmunozlawfirmpllc",
            "josemanuelmunoz", "julieaaron", "julieaaronlaw", "julieaaronlawpllc", "julieaaronlawllc",
          ]);

          if (existingListingNames.has(normalizedFirmName)) {
            if (active) {
              setFirmLoadError(
                "This law firm already has a listing on El Paso's Best Lawyers. Please contact the directory administrator to verify ownership and connect your existing listing. A duplicate profile has not been created."
              );
              setIsLoadingFirm(false);
            }
            return;
          }
          // Check all directory listings before creating a new firm.
          const { data: directoryFirms, error: directoryError } = await getAllFirms();
          if (directoryError || !directoryFirms) {
            if (active) {
              setFirmLoadError("Could not verify existing firm listings. Please try again.");
              setIsLoadingFirm(false);
            }
            return;
          }

          const normalizeListingName = (value: string) =>
            value.toLowerCase().replace(/[^a-z0-9]/g, "").replace(/(pllc|llc|llp|lp|pc|inc|corp|corporation|professionalcorporation)$/g, "");

          if (directoryFirms.some((firm) => normalizeListingName(firm.name || "") === normalizeListingName(firmName))) {
            if (active) {
              setFirmLoadError("This law firm already has a listing. Please contact support to request verified ownership. No duplicate profile was created.");
              setIsLoadingFirm(false);
            }
            return;
          }
          if (!firmName) {
            if (active) {
              setFirmLoadError(
                "Your account is confirmed, but the firm name could not be recovered from signup."
              );

              setIsLoadingFirm(
                false
              );
            }

            return;
          }

          if (!practiceArea) {
            if (active) {
              setFirmLoadError(
                "Your account is confirmed, but the selected practice area could not be recovered from signup."
              );

              setIsLoadingFirm(
                false
              );
            }

            return;
          }

          const {
            data: createdFirm,
            error:
              createError,
          } =
            await saveFirmProfile(
              user.id,
              {
                name:
                  firmName,

                phone:
                  phone || null,

                email: "",

                city:
                  "El Paso",

                state:
                  "TX",

                category:
                  practiceArea,

                primary_category:
                  practiceArea,

                practice_areas: [
                  practiceArea,
                ],

                specialties: [
                  practiceArea,
                ],

                plan:
                  "free",

                plan_key:
                  "free",

                is_featured:
                  false,

                is_exclusive:
                  false,

                is_verified:
                  false,

                verified:
                  false,

                approved:
                  false,

                is_active:
                  true,

                payment_status:
                  "unpaid",

                status:
                  "pending",
              }
            );

          if (
            createError ||
            !createdFirm
          ) {
            console.error(
              "Unable to create firm profile:",
              createError
            );

            if (active) {
              setFirmLoadError(
                createError?.message
                  ? `Your account is signed in, but the firm profile could not be created: ${createError.message}`
                  : "Your account is signed in, but the firm profile could not be created."
              );

              setIsLoadingFirm(
                false
              );
            }

            return;
          }

          if (
            requestedPlan &&
            requestedPlan !==
              "free"
          ) {
            localStorage.setItem(
              "pending-checkout-plan",
              requestedPlan
            );

            localStorage.setItem(
              "selected-firm-plan",
              requestedPlan
            );
          }

          localStorage.setItem(
            "pending-checkout-practice-area",
            practiceArea
          );

          localStorage.setItem(
            "selected-firm-practice-area",
            practiceArea
          );

          localStorage.removeItem(
            "pending-firm-profile"
          );

          localStorage.removeItem(
            "pending-firm-name"
          );

          localStorage.removeItem(
            "pending-firm-phone"
          );

          data = {
            id:
              createdFirm.id,

            name:
              createdFirm.name,

            plan:
              createdFirm.plan ??
              "free",

            plan_key:
              createdFirm.plan_key ??
              "free",

            user_id:
              createdFirm.user_id,
          };

          toast({
            title:
              "Firm profile connected",
            description:
              `${firmName} is now connected to your account.`,
          });
        }

        if (!active) {
          return;
        }

        setFirmId(
          String(
            data.id
          )
        );

        const databasePlan =
          data.plan_key ||
          data.plan ||
          "free";

        const normalizedPlan =
          databasePlan ===
          "basic"
            ? "free"
            : databasePlan;

        setCurrentPlan(
          normalizedPlan
        );

        setFirmLoadError("");
        setIsLoadingFirm(false);
      };

    void loadFirmData();

    return () => {
      active = false;
    };
  }, [
    user,
    toast,
  ]);

  const planData =
    plans.find(
      (plan) =>
        plan.id ===
        currentPlan
    );

  const planLimit =
    planData
      ?.attorneyProfileLimit ??
    0;

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardNav
        activeTab={
          activeTab
        }
        setActiveTab={
          setActiveTab
        }
        currentPlan={
          currentPlan
        }
      />

      <div className="container mx-auto px-4 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-end gap-3">
          <a href="/" className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-[#0F2A43] hover:bg-slate-50">Return to Website</a>
          {!isLoadingFirm && !firmLoadError && firmId && (
            <a href={`/firm/${encodeURIComponent(firmId)}`} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-[#1FA8A1] px-4 py-2 text-sm font-semibold text-white hover:bg-[#178D87]">View Public Profile ↗</a>
          )}
        </div>
        {!isConfigured && (
          <Alert
            variant="destructive"
            className="mb-6"
          >
            <AlertTriangle className="h-4 w-4" />

            <AlertTitle>
              Demo Mode
            </AlertTitle>

            <AlertDescription>
              Supabase is not
              configured. The
              dashboard is running
              in demo mode with
              limited functionality.
            </AlertDescription>
          </Alert>
        )}

        {firmLoadError && (
          <Alert
            variant="destructive"
            className="mb-6"
          >
            <AlertTriangle className="h-4 w-4" />

            <AlertTitle>
              Firm Profile Error
            </AlertTitle>

            <AlertDescription>
              {firmLoadError}
            </AlertDescription>
          </Alert>
        )}

        {activeTab === "profile" && (
          <>
            {isLoadingFirm && (
              <div role="status" className="rounded-lg border bg-white p-6">
                Connecting your firm profile...
              </div>
            )}
            {!isLoadingFirm && firmId && !firmLoadError && (
              <>
                <section aria-labelledby="firm-setup-heading" className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
                  <h2 id="firm-setup-heading" className="text-xl font-bold text-[#0F2A43]">Set up your firm profile</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    Complete your firm description, public contact details and practice areas below. Save your changes before moving to another section.
                  </p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {planLimit > 0 && (
                      <button type="button" onClick={() => setActiveTab("attorneys")} className="rounded-xl border border-slate-200 p-4 text-left text-sm hover:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600">
                        <span className="block font-semibold text-[#0F2A43]">Add your attorneys</span>
                        <span className="mt-1 block text-slate-600">Introduce your team and professional experience.</span>
                      </button>
                    )}
                    <button type="button" onClick={() => setActiveTab("media-community")} className="rounded-xl border border-slate-200 p-4 text-left text-sm hover:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600">
                      <span className="block font-semibold text-[#0F2A43]">Media &amp; Community</span>
                      <span className="mt-1 block text-slate-600">Explore opportunities to share articles, interviews and community initiatives.</span>
                    </button>
                    <button type="button" onClick={() => setActiveTab("subscription")} className="rounded-xl border border-slate-200 p-4 text-left text-sm hover:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600">
                      <span className="block font-semibold text-[#0F2A43]">Review membership</span>
                      <span className="mt-1 block text-slate-600">View your current plan and eligible features.</span>
                    </button>
                  </div>
                  <p className="mt-4 text-xs leading-5 text-slate-500">Profile publication, media contributions and premium placements remain subject to the applicable review and membership requirements.</p>
                </section>

                <ProfileEditor key={firmId} />
              </>
            )}
            {!isLoadingFirm && !firmId && !firmLoadError && (
              <div className="rounded-lg border bg-white p-6">
                No firm profile is connected to this account. <a className="font-semibold text-teal-800 underline" href="mailto:support@elpasosbestlawyers.com">Contact support</a> for assistance.
              </div>
            )}
          </>
        )}

        {activeTab ===
          "attorneys" && (
          <>
            {isLoadingFirm && (
              <div className="rounded-lg border bg-white p-6">
                Loading your firm
                profile...
              </div>
            )}

            {!isLoadingFirm &&
              firmId &&
              !firmLoadError && (
                <AttorneyManagement
                  firmId={
                    firmId
                  }
                  planLimit={
                    planLimit
                  }
                  currentCount={
                    attorneyCount
                  }
                  onCountChange={
                    setAttorneyCount
                  }
                />
              )}

            {!isLoadingFirm &&
              !firmId &&
              !firmLoadError && (
                <div className="rounded-lg border bg-white p-6">
                  No firm profile
                  was found for
                  this account.
                </div>
              )}
          </>
        )}

        {activeTab ===
          "reviews" && (
          <ReviewManagement />
        )}

        {activeTab ===
          "analytics" && (
          <Analytics />
        )}

        {activeTab === "inquiries" && (
          user && firmId && !isLoadingFirm && !firmLoadError
            ? <FirmInquiries key={user.id + ":" + firmId} firmId={firmId} />
            : <div className="rounded-lg border bg-white p-6">A connected firm profile is required to view inquiries.</div>
        )}

        {activeTab ===
          "subscription" && (
          <Subscription />
        )}

        {activeTab === "media-community" && (
          user && firmId && !isLoadingFirm && !firmLoadError
            ? <MediaCommunity key={user.id + ":" + firmId} firmId={firmId} />
            : <div className="rounded-lg border bg-white p-6">A connected firm profile is required to access media and community opportunities.</div>
        )}

{activeTab === "security" && (
          <AccountSecurity />
        )}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user, loading, isConfigured } = useAuth();

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div role="status" className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-teal-100 border-t-[#1FA8A1]" />
          <p className="mt-4 text-sm text-slate-600">
            Verifying your secure session...
          </p>
        </div>
      </main>
    );
  }

  if (!isConfigured) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="max-w-lg rounded-2xl border bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-[#0F2A43]">
            Dashboard unavailable
          </h1>
          <p className="mt-3 text-slate-600">
            Authentication is not configured in this environment.
          </p>
          <a href="/" className="mt-6 inline-block font-semibold text-[#147D79]">
            Return to Website
          </a>
        </div>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <DashboardContent key={user.id} />;
}
