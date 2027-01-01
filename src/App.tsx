import { LegalMediaStory } from "./components/LegalMediaLibrary";
import { Route, Routes, useLocation } from "react-router-dom";
import SocialLinks from "./components/SocialLinks";

import Index from "./pages/Index";

import NotFound from "./pages/NotFound";

import { AdminRoute } from "./components/AdminRoute";


















































import { practiceAreaPaths } from "./data/practiceAreaPaths";
import { deferPracticeAreaPage } from "./routes/deferredPracticeAreaPages";

function deferSpanishPage(
  path: string,
  topic: "immigration" | "employment" | "family" | "criminal" | "car"
) {
  return deferPracticeAreaPage([path], async () => {
    const { default: Page } = await import("./pages/SpanishLegalPage");
    return { default: () => <Page topic={topic} /> };
  });
}

const SpanishImmigration = deferSpanishPage(
  "/es/abogados-de-inmigracion-el-paso", "immigration"
);
const SpanishEmployment = deferSpanishPage(
  "/es/abogados-de-derecho-laboral-el-paso", "employment"
);
const SpanishFamily = deferSpanishPage(
  "/es/abogados-de-derecho-familiar-el-paso", "family"
);
const SpanishCriminal = deferSpanishPage(
  "/es/abogados-de-defensa-penal-el-paso", "criminal"
);
const SpanishCar = deferSpanishPage(
  "/es/abogados-de-accidentes-de-auto-el-paso", "car"
);
const Login = deferPracticeAreaPage(["/login"], () => import("./pages/Login"));
const Signup = deferPracticeAreaPage(["/signup"], () => import("./pages/Signup"));
const Pricing = deferPracticeAreaPage(["/pricing"], () => import("./pages/Pricing"));
const ForLawFirms = deferPracticeAreaPage(["/for-law-firms"], () => import("./pages/ForLawFirms"));
const AuthCallback = deferPracticeAreaPage(["/auth/callback"], () => import("./pages/AuthCallback"));
const ResetPassword = deferPracticeAreaPage(["/reset-password"], () => import("./pages/ResetPassword"));
const AttorneyDetails = deferPracticeAreaPage(["/attorney/:id"], () => import("./pages/AttorneyDetails"));
const FirmProfilePage = deferPracticeAreaPage(["/firm/:id"], () => import("./pages/FirmProfilePage"));
const InjuryHelp = deferPracticeAreaPage(["/injury-help"], () => import("./pages/InjuryHelp"));
const Guides = deferPracticeAreaPage(["/guides"], () => import("./pages/Guides"));
const LegalMedia = deferPracticeAreaPage(["/legal-media"], () => import("./pages/LegalMedia"));
const CommunityLegalResources = deferPracticeAreaPage(["/community-legal-resources"], () => import("./pages/CommunityLegalResources"));
const SupportRecovery = deferPracticeAreaPage(["/support-and-recovery"], () => import("./pages/SupportRecovery"));
const GuideArticle = deferPracticeAreaPage(["/guides/:slug"], () => import("./pages/GuideArticle"));
const FeaturedBadge = deferPracticeAreaPage(["/featured-on-el-pasos-best-lawyers"], () => import("./pages/FeaturedBadge"));
const Privacy = deferPracticeAreaPage(["/privacy"], () => import("./pages/Privacy"));
const Terms = deferPracticeAreaPage(["/terms"], () => import("./pages/Terms"));

const practiceAreaPages = practiceAreaPaths.map(path => ({ path }));
import { AuthProvider } from "./contexts/AuthContext";
import {
  lazy as lazyPrivatePage,
  Suspense as PrivatePageSuspense,
} from "react";

const Dashboard = lazyPrivatePage(
  () => import("./pages/Dashboard")
);

const AdminDashboard = lazyPrivatePage(
  () => import("./pages/AdminDashboard")
);

function PrivatePageLoading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50">
      <div role="status" className="text-center">
        <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-teal-100 border-t-[#1FA8A1]" />
        <p className="mt-4 text-sm text-slate-600">
          Loading your dashboard...
        </p>
      </div>
    </main>
  );
}

const customPracticeAreaPaths = [
  "/el-paso-personal-injury-lawyers",
  "/el-paso-wage-hour-lawyers",
  "/el-paso-workplace-discrimination-lawyers",
  "/el-paso-criminal-defense-lawyers",
  "/el-paso-immigration-lawyers",
  "/el-paso-car-accident-lawyers",
  "/el-paso-dog-bite-lawyers",
  "/el-paso-slip-and-fall-lawyers",
  "/el-paso-truck-accident-lawyers",
  "/el-paso-motorcycle-accident-lawyers",
  "/el-paso-bicycle-accident-lawyers",
  "/el-paso-wrongful-termination-lawyers",
  "/el-paso-employment-lawyers",
  "/el-paso-age-discrimination-lawyers",
  "/el-paso-sex-discrimination-lawyers",
  "/el-paso-wrongful-death-lawyers",
  "/el-paso-overtime-pay-disputes-lawyers",
  "/el-paso-workers-compensation-lawyers",
  "/el-paso-brain-injury-lawyers",
  "/el-paso-catastrophic-injury-lawyers",
  "/el-paso-construction-accident-lawyers",
  "/el-paso-medical-malpractice-lawyers",
  "/el-paso-premises-liability-lawyers",
  "/el-paso-product-liability-lawyers",
  "/el-paso-pedestrian-accident-lawyers",
  "/el-paso-rideshare-accident-lawyers",
  "/el-paso-uninsured-motorist-lawyers",
  "/el-paso-drunk-driving-accident-lawyers",
  "/el-paso-distracted-driving-accident-lawyers",
  "/el-paso-rear-end-accident-lawyers",
  "/el-paso-hit-and-run-accident-lawyers",
  "/el-paso-intersection-accident-lawyers",
  "/el-paso-highway-accident-lawyers",
  "/el-paso-multi-vehicle-accident-lawyers",
  "/el-paso-head-on-collision-lawyers",
  "/el-paso-wrong-way-accident-lawyers",
  "/el-paso-t-bone-accident-lawyers",
  "/el-paso-rollover-accident-lawyers",
  "/el-paso-sideswipe-accident-lawyers",
  "/el-paso-lane-change-accident-lawyers",
  "/el-paso-merging-accident-lawyers",
  "/el-paso-failure-to-yield-accident-lawyers",
  "/el-paso-red-light-accident-lawyers",
  "/el-paso-dwi-lawyers",
  "/el-paso-family-lawyers",
  "/el-paso-estate-planning-lawyers",
];

const PersonalInjury = deferPracticeAreaPage(["/el-paso-personal-injury-lawyers"], () => import("./pages/PersonalInjury"));

const WageHour = deferPracticeAreaPage(["/el-paso-wage-hour-lawyers"], () => import("./pages/WageHour"));

const WorkplaceDiscrimination = deferPracticeAreaPage(["/el-paso-workplace-discrimination-lawyers"], () => import("./pages/WorkplaceDiscrimination"));

const CriminalDefense = deferPracticeAreaPage(["/el-paso-criminal-defense-lawyers"], () => import("./pages/CriminalDefense"));

const Immigration = deferPracticeAreaPage(["/el-paso-immigration-lawyers"], () => import("./pages/Immigration"));

const CarAccidentLawyers = deferPracticeAreaPage(["/el-paso-car-accident-lawyers"], () => import("./pages/CarAccidentLawyers"));

const DogBite = deferPracticeAreaPage(["/el-paso-dog-bite-lawyers"], () => import("./pages/DogBite"));

const SlipAndFall = deferPracticeAreaPage(["/el-paso-slip-and-fall-lawyers"], () => import("./pages/SlipAndFall"));

const TruckAccidentLawyers = deferPracticeAreaPage(["/el-paso-truck-accident-lawyers"], () => import("./pages/TruckAccidentLawyers"));

const MotorcycleAccident = deferPracticeAreaPage(["/el-paso-motorcycle-accident-lawyers"], () => import("./pages/MotorcycleAccident"));

const BicycleAccident = deferPracticeAreaPage(["/el-paso-bicycle-accident-lawyers"], () => import("./pages/BicycleAccident"));

const WrongfulTermination = deferPracticeAreaPage(["/el-paso-wrongful-termination-lawyers"], () => import("./pages/WrongfulTermination"));

const EmploymentLaw = deferPracticeAreaPage(["/el-paso-employment-lawyers"], () => import("./pages/EmploymentLaw"));

const AgeDiscrimination = deferPracticeAreaPage(["/el-paso-age-discrimination-lawyers"], () => import("./pages/AgeDiscrimination"));

const SexDiscrimination = deferPracticeAreaPage(["/el-paso-sex-discrimination-lawyers"], () => import("./pages/SexDiscrimination"));

const WrongfulDeath = deferPracticeAreaPage(["/el-paso-wrongful-death-lawyers"], () => import("./pages/WrongfulDeath"));

const OvertimePayDisputes = deferPracticeAreaPage(["/el-paso-overtime-pay-disputes-lawyers"], () => import("./pages/OvertimePayDisputes"));

const WorkersCompensation = deferPracticeAreaPage(["/el-paso-workers-compensation-lawyers"], () => import("./pages/WorkersCompensation"));

const BrainInjury = deferPracticeAreaPage(["/el-paso-brain-injury-lawyers"], () => import("./pages/BrainInjury"));

const CatastrophicInjury = deferPracticeAreaPage(["/el-paso-catastrophic-injury-lawyers"], () => import("./pages/CatastrophicInjury"));

const ConstructionAccident = deferPracticeAreaPage(["/el-paso-construction-accident-lawyers"], () => import("./pages/ConstructionAccident"));

const MedicalMalpractice = deferPracticeAreaPage(["/el-paso-medical-malpractice-lawyers"], () => import("./pages/MedicalMalpractice"));

const PremisesLiability = deferPracticeAreaPage(["/el-paso-premises-liability-lawyers"], () => import("./pages/PremisesLiability"));

const ProductLiability = deferPracticeAreaPage(["/el-paso-product-liability-lawyers"], () => import("./pages/ProductLiability"));

const PedestrianAccident = deferPracticeAreaPage(["/el-paso-pedestrian-accident-lawyers"], () => import("./pages/PedestrianAccident"));

const RideshareAccident = deferPracticeAreaPage(["/el-paso-rideshare-accident-lawyers"], () => import("./pages/RideshareAccident"));

const UninsuredMotorist = deferPracticeAreaPage(["/el-paso-uninsured-motorist-lawyers"], () => import("./pages/UninsuredMotorist"));

const DrunkDrivingAccident = deferPracticeAreaPage(["/el-paso-drunk-driving-accident-lawyers"], () => import("./pages/DrunkDrivingAccident"));

const DistractedDrivingAccident = deferPracticeAreaPage(["/el-paso-distracted-driving-accident-lawyers"], () => import("./pages/DistractedDrivingAccident"));

const RearEndAccident = deferPracticeAreaPage(["/el-paso-rear-end-accident-lawyers"], () => import("./pages/RearEndAccident"));

const HitAndRunAccident = deferPracticeAreaPage(["/el-paso-hit-and-run-accident-lawyers"], () => import("./pages/HitAndRunAccident"));

const IntersectionAccident = deferPracticeAreaPage(["/el-paso-intersection-accident-lawyers"], () => import("./pages/IntersectionAccident"));

const HighwayAccident = deferPracticeAreaPage(["/el-paso-highway-accident-lawyers"], () => import("./pages/HighwayAccident"));

const MultiVehicleAccident = deferPracticeAreaPage(["/el-paso-multi-vehicle-accident-lawyers"], () => import("./pages/MultiVehicleAccident"));

const HeadOnCollision = deferPracticeAreaPage(["/el-paso-head-on-collision-lawyers"], () => import("./pages/HeadOnCollision"));

const WrongWayAccident = deferPracticeAreaPage(["/el-paso-wrong-way-accident-lawyers"], () => import("./pages/WrongWayAccident"));

const TBoneAccident = deferPracticeAreaPage(["/el-paso-t-bone-accident-lawyers"], () => import("./pages/TBoneAccident"));

const RolloverAccident = deferPracticeAreaPage(["/el-paso-rollover-accident-lawyers"], () => import("./pages/RolloverAccident"));

const SideswipeAccident = deferPracticeAreaPage(["/el-paso-sideswipe-accident-lawyers"], () => import("./pages/SideswipeAccident"));

const LaneChangeAccident = deferPracticeAreaPage(["/el-paso-lane-change-accident-lawyers"], () => import("./pages/LaneChangeAccident"));

const MergingAccident = deferPracticeAreaPage(["/el-paso-merging-accident-lawyers"], () => import("./pages/MergingAccident"));

const FailureToYieldAccident = deferPracticeAreaPage(["/el-paso-failure-to-yield-accident-lawyers"], () => import("./pages/FailureToYieldAccident"));

const RedLightAccident = deferPracticeAreaPage(["/el-paso-red-light-accident-lawyers"], () => import("./pages/RedLightAccident"));

const DWI = deferPracticeAreaPage(["/el-paso-dwi-lawyers"], () => import("./pages/DWI"));

const FamilyLaw = deferPracticeAreaPage(["/el-paso-family-lawyers"], () => import("./pages/FamilyLaw"));

const EstatePlanning = deferPracticeAreaPage(["/el-paso-estate-planning-lawyers"], () => import("./pages/EstatePlanning"));


const PracticeAreaPage = deferPracticeAreaPage(
  practiceAreaPaths.filter(
    route => !customPracticeAreaPaths.includes(route)
  ),
  () => import("./pages/PracticeAreaPage")
);


export default function App() {
  const { pathname } = useLocation();
  const publicPath = pathname.replace(/\/+$/, "") || "/";

  const showSocialStrip =
    customPracticeAreaPaths.includes(publicPath) ||
    practiceAreaPages.some((page) => page.path === publicPath) ||
    [
      "/pricing",
      "/for-law-firms",
      "/es/abogados-de-inmigracion-el-paso",
      "/es/abogados-de-derecho-laboral-el-paso",
      "/es/abogados-de-derecho-familiar-el-paso",
      "/es/abogados-de-defensa-penal-el-paso",
      "/es/abogados-de-accidentes-de-auto-el-paso",
    ].includes(publicPath) ||
    /^\/(firm|attorney)\/[^/]+$/.test(publicPath);

  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/es/abogados-de-inmigracion-el-paso" element={<SpanishImmigration />} />
        <Route path="/es/abogados-de-derecho-laboral-el-paso" element={<SpanishEmployment />} />
        <Route path="/es/abogados-de-derecho-familiar-el-paso" element={<SpanishFamily />} />
        <Route path="/es/abogados-de-defensa-penal-el-paso" element={<SpanishCriminal />} />
        <Route path="/es/abogados-de-accidentes-de-auto-el-paso" element={<SpanishCar />} />

        <Route
          path="/el-paso-personal-injury-lawyers"
          element={<PersonalInjury />}
        />
        <Route path="/injury-help" element={<InjuryHelp />} />
        <Route path="/el-paso-wage-hour-lawyers" element={<WageHour />} />
        <Route
          path="/el-paso-workplace-discrimination-lawyers"
          element={<WorkplaceDiscrimination />}
        />
        <Route
          path="/el-paso-criminal-defense-lawyers"
          element={<CriminalDefense />}
        />
        <Route
          path="/el-paso-immigration-lawyers"
          element={<Immigration />}
        />
        <Route
          path="/el-paso-car-accident-lawyers"
          element={<CarAccidentLawyers />}
        />
        <Route path="/el-paso-dog-bite-lawyers" element={<DogBite />} />
        <Route
          path="/el-paso-slip-and-fall-lawyers"
          element={<SlipAndFall />}
        />
        <Route
          path="/el-paso-truck-accident-lawyers"
          element={<TruckAccidentLawyers />}
        />
        <Route
          path="/el-paso-motorcycle-accident-lawyers"
          element={<MotorcycleAccident />}
        />
        <Route
          path="/el-paso-bicycle-accident-lawyers"
          element={<BicycleAccident />}
        />
        <Route
          path="/el-paso-wrongful-termination-lawyers"
          element={<WrongfulTermination />}
        />
        <Route
          path="/el-paso-employment-lawyers"
          element={<EmploymentLaw />}
        />
        <Route
          path="/el-paso-age-discrimination-lawyers"
          element={<AgeDiscrimination />}
        />
        <Route
          path="/el-paso-sex-discrimination-lawyers"
          element={<SexDiscrimination />}
        />
        <Route
          path="/el-paso-wrongful-death-lawyers"
          element={<WrongfulDeath />}
        />
        <Route
          path="/el-paso-overtime-pay-disputes-lawyers"
          element={<OvertimePayDisputes />}
        />
        <Route
          path="/el-paso-workers-compensation-lawyers"
          element={<WorkersCompensation />}
        />
        <Route
          path="/el-paso-brain-injury-lawyers"
          element={<BrainInjury />}
        />
        <Route
          path="/el-paso-catastrophic-injury-lawyers"
          element={<CatastrophicInjury />}
        />
        <Route
          path="/el-paso-construction-accident-lawyers"
          element={<ConstructionAccident />}
        />
        <Route
          path="/el-paso-medical-malpractice-lawyers"
          element={<MedicalMalpractice />}
        />
        <Route
          path="/el-paso-premises-liability-lawyers"
          element={<PremisesLiability />}
        />
        <Route
          path="/el-paso-product-liability-lawyers"
          element={<ProductLiability />}
        />
        <Route
          path="/el-paso-pedestrian-accident-lawyers"
          element={<PedestrianAccident />}
        />
        <Route
          path="/el-paso-rideshare-accident-lawyers"
          element={<RideshareAccident />}
        />
        <Route
          path="/el-paso-uninsured-motorist-lawyers"
          element={<UninsuredMotorist />}
        />
        <Route
          path="/el-paso-drunk-driving-accident-lawyers"
          element={<DrunkDrivingAccident />}
        />
        <Route
          path="/el-paso-distracted-driving-accident-lawyers"
          element={<DistractedDrivingAccident />}
        />
        <Route
          path="/el-paso-rear-end-accident-lawyers"
          element={<RearEndAccident />}
        />
        <Route
          path="/el-paso-hit-and-run-accident-lawyers"
          element={<HitAndRunAccident />}
        />
        <Route
          path="/el-paso-intersection-accident-lawyers"
          element={<IntersectionAccident />}
        />
        <Route
          path="/el-paso-highway-accident-lawyers"
          element={<HighwayAccident />}
        />
        <Route
          path="/el-paso-multi-vehicle-accident-lawyers"
          element={<MultiVehicleAccident />}
        />
        <Route
          path="/el-paso-head-on-collision-lawyers"
          element={<HeadOnCollision />}
        />
        <Route
          path="/el-paso-wrong-way-accident-lawyers"
          element={<WrongWayAccident />}
        />
        <Route
          path="/el-paso-t-bone-accident-lawyers"
          element={<TBoneAccident />}
        />
        <Route
          path="/el-paso-rollover-accident-lawyers"
          element={<RolloverAccident />}
        />
        <Route
          path="/el-paso-sideswipe-accident-lawyers"
          element={<SideswipeAccident />}
        />
        <Route
          path="/el-paso-lane-change-accident-lawyers"
          element={<LaneChangeAccident />}
        />
        <Route
          path="/el-paso-merging-accident-lawyers"
          element={<MergingAccident />}
        />
        <Route
          path="/el-paso-failure-to-yield-accident-lawyers"
          element={<FailureToYieldAccident />}
        />
        <Route
          path="/el-paso-red-light-accident-lawyers"
          element={<RedLightAccident />}
        />

        <Route path="/el-paso-dwi-lawyers" element={<DWI />} />
        <Route path="/el-paso-family-lawyers" element={<FamilyLaw />} />
        <Route
          path="/el-paso-estate-planning-lawyers"
          element={<EstatePlanning />}
        />

        {practiceAreaPages
          .filter((page) => !customPracticeAreaPaths.includes(page.path))
          .map((page) => (
            <Route
              key={page.path}
              path={page.path}
              element={<PracticeAreaPage />}
            />
          ))}

        <Route path="/community-legal-resources" element={<CommunityLegalResources />} />
        <Route path="/support-and-recovery" element={<SupportRecovery />} />
        <Route path="/guides" element={<Guides />} />
        <Route path="/legal-media" element={<LegalMedia />} />
            <Route path="/legal-media/:slug" element={<LegalMediaStory />} />
        <Route path="/guides/:slug" element={<GuideArticle />} />

        <Route
          path="/featured-on-el-pasos-best-lawyers"
          element={<FeaturedBadge />}
        />

        <Route path="/pricing" element={<Pricing />} />
<Route path="/for-law-firms" element={<ForLawFirms />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route
          path="/dashboard"
          element={
            <PrivatePageSuspense fallback={<PrivatePageLoading />}>
              <Dashboard />
            </PrivatePageSuspense>
          }
        />
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <PrivatePageSuspense fallback={<PrivatePageLoading />}>
                <AdminDashboard />
              </PrivatePageSuspense>
            </AdminRoute>
          }
        />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/attorney/:id" element={<AttorneyDetails />} />
        <Route path="/firm/:id" element={<FirmProfilePage />} />

        <Route path="*" element={<NotFound />} />
      </Routes>
      {showSocialStrip && (
        <footer className="bg-[#0F2A43] text-white">
          <div className="mx-auto max-w-7xl px-6 py-6">
            <SocialLinks spanish={publicPath.startsWith("/es/")} />
            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-gray-300">
              <span>
                {publicPath.startsWith("/es/") ? "Soporte de EPBL:" : "EPBL Support:"}
              </span>
              <a
                href="tel:+19152659680"
                className="font-medium text-[#D4A62A] hover:underline"
              >
                (915) 265-9680
              </a>
              <a
                href="mailto:support@elpasosbestlawyers.com"
                className="basis-full break-all font-medium text-[#D4A62A] hover:underline"
              >
                support@elpasosbestlawyers.com
              </a>
            </div>
          </div>
        </footer>
      )}
    </AuthProvider>
  );
}