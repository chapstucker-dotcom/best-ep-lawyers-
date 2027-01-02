import PracticeAreaStructuredData from "../components/PracticeAreaStructuredData";
import { useEffect } from "react";
import { Link } from "react-router-dom";

import LeadCaptureForm from "../components/LeadCaptureForm";
import PracticeAreaFirmDirectory from "../components/PracticeAreaFirmDirectory";
import type { PracticeAreaPageData } from "../data/practiceAreaPages";

const caseTypes = [
  {
    title: "Car Accidents",
    description:
      "Compare El Paso lawyers handling car crashes, insurance disputes, serious injuries, and uninsured or underinsured motorist claims.",
    path: "/el-paso-car-accident-lawyers",
  },
  {
    title: "Truck Accidents",
    description:
      "Find attorneys for commercial truck and 18-wheeler crashes involving trucking companies, insurers, and complex liability issues.",
    path: "/el-paso-truck-accident-lawyers",
  },
  {
    title: "Motorcycle Accidents",
    description:
      "Explore lawyers handling motorcycle collisions, serious injuries, insurance claims, and fatal crashes.",
    path: "/el-paso-motorcycle-accident-lawyers",
  },
  {
    title: "Medical Malpractice",
    description:
      "Compare El Paso attorneys handling injuries involving alleged medical negligence, healthcare errors, and related malpractice claims.",
    path: "/el-paso-medical-malpractice-lawyers",
  },
  {
    title: "Slip and Fall",
    description:
      "Compare attorneys for premises-liability claims involving unsafe property conditions, falls, and resulting injuries.",
    path: "/el-paso-slip-and-fall-lawyers",
  },
  {
    title: "Premises Liability",
    description:
      "Compare El Paso lawyers for injuries involving unsafe apartments, businesses, inadequate security and dangerous property conditions.",
    path: "/el-paso-premises-liability-lawyers/",
  },
  {
    title: "Dog Bites",
    description:
      "Find El Paso lawyers handling dog attacks, bite injuries, scarring, medical expenses, and related liability claims.",
    path: "/el-paso-dog-bite-lawyers",
  },
  {
    title: "Catastrophic Injuries",
    description:
      "Compare attorneys for life-altering injuries, permanent impairment, long-term care needs, and complex injury claims.",
    path: "/el-paso-catastrophic-injury-lawyers/",
  },
  {
    title: "Brain Injuries",
    description:
      "Explore legal options for traumatic brain injuries, head injuries, and their long-term effects.",
    path: "/el-paso-brain-injury-lawyers/",
  },
  {
    title: "Construction Accidents",
    description:
      "Find attorneys handling construction-related injuries and potential third-party liability claims.",
    path: "/el-paso-construction-accident-lawyers/",
  },
  {
    title: "Pedestrian Accidents",
    description:
      "Compare lawyers handling injuries involving pedestrians struck by vehicles and disputed insurance claims.",
    path: "/el-paso-pedestrian-accident-lawyers/",
  },
  {
    title: "Bicycle Accidents",
    description:
      "Explore attorneys handling bicycle collisions, serious injuries, and related insurance disputes.",
    path: "/el-paso-bicycle-accident-lawyers/",
  },
  {
    title: "Wrongful Death",
    description:
      "Explore attorneys who represent families in fatal accident and wrongful-death matters.",
    path: "/el-paso-wrongful-death-lawyers",
  },
];

const faqs = [
  {
    question: "How do I find a personal injury lawyer in El Paso?",
    answer:
      "Start by comparing attorneys who regularly handle the type of accident or injury involved in your case. Review the lawyer's practice focus, experience, consultation process, fee agreement, and whether the firm appears equipped to handle the investigation and insurance issues your claim may require.",
  },
  {
    question: "How much does a personal injury lawyer cost in El Paso?",
    answer:
      "Many personal injury attorneys use contingency-fee agreements, meaning the attorney's fee is generally tied to a recovery rather than an upfront hourly charge. Terms and case expenses vary by firm, so review the written fee agreement carefully before hiring an attorney.",
  },
  {
    question:
      "What types of cases do El Paso personal injury attorneys handle?",
    answer:
      "Personal injury practices may handle car accidents, truck crashes, motorcycle accidents, pedestrian and bicycle injuries, slip-and-fall incidents, dog bites, serious injuries, wrongful death, and disputes with insurance companies. Individual firms may focus on only some of these matters.",
  },
  {
    question:
      "How long do I have to file a personal injury claim in Texas?",
    answer:
      "Texas law imposes deadlines on injury claims, and the applicable deadline can depend on the facts, the defendant, and the type of claim. Some matters can involve shorter notice requirements or special rules, so speaking with a qualified Texas attorney promptly can help identify the deadline that applies to a particular case.",
  },
  {
    question:
      "What should I bring to a personal injury consultation?",
    answer:
      "Useful materials can include accident reports, photographs, medical records and bills, insurance information, witness details, correspondence with insurers, proof of lost income, and a timeline of what happened. An attorney can tell you what additional evidence may be important.",
  },
  {
    question:
      "What should I look for when comparing personal injury attorneys?",
    answer:
      "Consider whether the attorney handles your type of case, how the firm communicates with clients, who will work on the matter, how fees and expenses are structured, and what experience the firm has with negotiations and litigation. The right fit depends on the facts and needs of your case.",
  },
];

const personalInjuryDirectoryPage: PracticeAreaPageData = {
  path: "/el-paso-personal-injury-lawyers",
  shortTitle: "Personal Injury",
  title: "Personal Injury Lawyers in El Paso, TX",

  description:
    "Compare El Paso personal injury law firms handling car accidents, truck crashes, motorcycle accidents, slip and falls, dog bites, wrongful death, and insurance disputes.",

  metaDescription:
    "Compare personal injury lawyers in El Paso, Texas for accidents, serious injuries, wrongful death, and insurance disputes.",

  heroText:
    "Compare El Paso personal injury attorneys and law firms by practice focus, experience, and contact information.",

  topics: [
    "Car Accidents",
    "Truck Accidents",
    "Motorcycle Accidents",
    "Slip and Fall",
    "Dog Bites",
    "Wrongful Death",
  ],

  overview: [],
  whenToHire: [],
  localContent: [],
  faqs: [],
  relatedPages: [],
  resourceLinks: [],
  lastUpdated: "August 21, 2026",
};

export default function PersonalInjury() {
  useEffect(() => {
    const title =
      "Personal Injury Lawyers in El Paso, TX | Compare Local Attorneys";

    const description =
      "Compare personal injury lawyers in El Paso, Texas for car accidents, truck crashes, slip and falls, dog bites, serious injuries, wrongful death, and insurance disputes.";

    document.title = title;

    const setMeta = (name: string, content: string) => {
      let tag = document.querySelector(
        `meta[name="${name}"]`
      ) as HTMLMetaElement | null;

      if (!tag) {
        tag = document.createElement("meta");
        tag.name = name;
        document.head.appendChild(tag);
      }

      tag.content = content;
    };

    const setProperty = (property: string, content: string) => {
      let tag = document.querySelector(
        `meta[property="${property}"]`
      ) as HTMLMetaElement | null;

      if (!tag) {
        tag = document.createElement("meta");
        tag.setAttribute("property", property);
        document.head.appendChild(tag);
      }

      tag.content = content;
    };

    setMeta("description", description);

    setMeta(
      "keywords",
      "El Paso personal injury lawyer, personal injury attorney El Paso, personal injury lawyers El Paso TX, injury lawyer El Paso, car accident lawyer El Paso, truck accident lawyer El Paso"
    );

    setMeta("robots", "index, follow");

    setProperty("og:title", title);
    setProperty("og:description", description);
    setProperty("og:type", "website");

    const canonicalUrl =
      "https://www.elpasosbestlawyers.com/el-paso-personal-injury-lawyers/";

    let canonical = document.querySelector(
      'link[rel="canonical"]'
    ) as HTMLLinkElement | null;

    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }

    canonical.href = canonicalUrl;
    setProperty("og:url", canonicalUrl);

  }, []);

  const scrollToFirms = () => {
    document.getElementById("personal-injury-directory")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      {/* HERO */}
      <section className="border-b border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950">
        <div className="mx-auto max-w-6xl px-6 py-16 md:py-24">
          <nav
            className="mb-8 text-sm text-slate-400"
            aria-label="Breadcrumb"
          >
            <Link to="/" className="hover:text-amber-400">
              Home
            </Link>

            <span className="mx-2">/</span>

            <span className="text-white">
              Personal Injury Lawyers
            </span>
          </nav>

          <div className="max-w-4xl">
            <p className="mb-4 font-semibold uppercase tracking-[0.18em] text-amber-400">
              El Paso, Texas Attorney Directory
            </p>

            <PracticeAreaStructuredData path={"/el-paso-personal-injury-lawyers"} name={"Compare Personal Injury Lawyers in El Paso, TX"} />
          <h1 className="text-4xl font-extrabold leading-tight text-amber-400 md:text-6xl">
              Compare Personal Injury Lawyers in El Paso, TX
            </h1>

            <p className="mt-7 max-w-3xl text-lg leading-8 text-slate-300 md:text-xl">
              Compare El Paso personal injury lawyers for car accidents,
              truck crashes, motorcycle wrecks, slip and falls, dog bites,
              serious injuries, wrongful death, and insurance disputes.
              Explore local legal resources and find attorneys who handle
              the type of injury claim you are facing.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <button
                onClick={scrollToFirms}
                className="rounded-xl bg-amber-400 px-6 py-3 font-bold text-slate-950 transition hover:bg-amber-300"
              >
                Compare Personal Injury Lawyers
              </button>

              <a
                href="#personal-injury-consultation"
                className="rounded-xl border border-amber-400 px-6 py-3 font-semibold text-amber-400 transition hover:bg-amber-400 hover:text-slate-950"
              >
                Request a Consultation
              </a>
              <Link
                to="/"
                className="rounded-xl border border-slate-600 px-6 py-3 font-semibold text-white transition hover:border-amber-400 hover:text-amber-400"
              >
                Browse All Practice Areas
              </Link>
            </div>
            <p className="mt-4 max-w-3xl text-sm leading-6 text-slate-400">
              You can choose whether to share your inquiry with eligible participating firms or submit it to El Paso&apos;s Best Lawyers only. A referral or representation is not guaranteed.
            </p>
          </div>
        </div>
      </section>

      {/* LIVE PERSONAL INJURY DIRECTORY */}
      <div id="personal-injury-directory" className="scroll-mt-24">
        <div className="mx-auto max-w-7xl px-6 pt-8">
          <div className="rounded-xl border border-amber-400/25 bg-slate-900 px-6 py-5">
            <h2 className="text-lg font-bold text-amber-400">
              Choosing the right personal injury attorney
            </h2>
            <p className="mt-2 max-w-4xl text-sm leading-7 text-slate-300">
              Firms listed here serve the broader Personal Injury category.
              Some also identify specific areas of practice. A category
              listing does not necessarily mean a firm handles every type
              of injury claim. Review each firm's profile and confirm its
              experience with your particular case before choosing an attorney.
            </p>
          </div>
        </div>
        <PracticeAreaFirmDirectory page={personalInjuryDirectoryPage} />
      </div>

      {/* CONSUMER CONVERSION AFTER DIRECTORY */}
      <section
        aria-labelledby="pi-next-step-heading"
        className="border-y border-amber-400/20 bg-[#0b2348]"
      >
        <div className="mx-auto max-w-6xl px-6 py-12 md:py-16">
          <div className="grid gap-8 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <p className="text-sm font-bold uppercase tracking-widest text-amber-400">
                Your Next Step
              </p>
              <h2
                id="pi-next-step-heading"
                className="mt-3 text-2xl font-bold text-white md:text-3xl"
              >
                Need help finding the right personal injury attorney?
              </h2>
              <p className="mt-4 max-w-2xl leading-7 text-slate-300">
                Tell us about your legal matter. We can review your inquiry
                for possible referral to an eligible participating law firm.
                You can also contact firms directly using their listings above.
              </p>
              <p className="mt-3 text-sm leading-6 text-slate-400">
                A referral, consultation, or legal representation is not guaranteed.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row md:flex-col">
              <a
                href="#personal-injury-consultation"
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-amber-400 px-6 py-3 text-center font-bold text-slate-950 transition hover:bg-amber-300"
              >
                Request Help Finding an Attorney
              </a>
              <a
                href="#personal-injury-directory"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-500 px-6 py-3 text-center font-semibold text-white transition hover:border-amber-400 hover:text-amber-400"
              >
                Review Attorney Listings
              </a>
            </div>
          </div>
        </div>
      </section>
      {/* INTRO */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="grid gap-10 lg:grid-cols-[1.35fr_.65fr]">
          <article>
            <h2 className="text-3xl font-bold text-white">
              El Paso Personal Injury Attorneys
            </h2>

            <p className="mt-5 text-lg leading-8 text-slate-300">
              An unexpected injury can create medical bills, time away
              from work, insurance questions, and uncertainty about who is
              responsible. Personal injury law generally addresses
              situations in which a person claims to have been harmed
              because of another person or company&apos;s negligence or
              wrongful conduct.
            </p>

            <p className="mt-5 text-lg leading-8 text-slate-300">
              El Paso personal injury attorneys may investigate how an
              accident occurred, preserve evidence, communicate with
              insurance companies, document damages, evaluate potential
              defendants, and advise clients about settlement or
              litigation. The specific work required depends on the facts
              of each case.
            </p>

            <p className="mt-5 text-lg leading-8 text-slate-300">
              El Paso&apos;s Best Lawyers is a local attorney directory. We
              help people compare lawyers by practice area; we are not a law
              firm and do not provide legal advice.
            </p>
          </article>

          <aside className="rounded-2xl border border-slate-800 bg-slate-900 p-7">
            <h2 className="text-xl font-bold text-amber-400">
              Common reasons people search for an injury lawyer
            </h2>

            <ul className="mt-5 list-disc space-y-3 pl-5 text-slate-300">
              <li>Serious injuries after a vehicle crash</li>
              <li>Disputes over fault or insurance coverage</li>
              <li>Medical bills and lost income after an accident</li>
              <li>Injuries caused by unsafe property conditions</li>
              <li>Dog attacks and bite injuries</li>
              <li>Fatal accidents involving a family member</li>
            </ul>
          </aside>
        </div>
      </section>

      {/* PRACTICE AREAS */}
      <section className="border-y border-slate-800 bg-slate-900/50">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <div className="max-w-3xl">
            <p className="font-semibold uppercase tracking-[0.16em] text-amber-400">
              Injury & Accident Practice Areas
            </p>

            <h2 className="mt-3 text-3xl font-bold">
              Find an El Paso lawyer for your type of injury case
            </h2>

            <p className="mt-4 leading-7 text-slate-300">
              Personal injury is a broad practice area. These focused pages
              can help you compare attorneys for a specific type of accident
              or claim.
            </p>
          </div>

          <div className="mt-9 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {caseTypes.map((item) => (
              <Link
                key={item.title}
                to={item.path}
                className="rounded-2xl border border-slate-800 bg-slate-950 p-6 transition hover:-translate-y-1 hover:border-amber-400"
              >
                <h3 className="text-xl font-bold text-amber-400">
                  {item.title}
                </h3>

                <p className="mt-3 leading-7 text-slate-300">
                  {item.description}
                </p>

                <span className="mt-5 inline-block font-semibold text-white">
                  Compare lawyers &rarr;
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* WHAT LAWYERS HELP WITH */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="text-3xl font-bold">
          What can a personal injury lawyer help with?
        </h2>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-800 p-7">
            <h3 className="text-xl font-bold text-amber-400">
              Investigating the accident
            </h3>

            <p className="mt-3 leading-7 text-slate-300">
              Depending on the case, an attorney may review reports,
              photographs, witness information, medical records, video,
              insurance documents, vehicle evidence, property conditions,
              or other materials relevant to responsibility.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 p-7">
            <h3 className="text-xl font-bold text-amber-400">
              Identifying responsible parties
            </h3>

            <p className="mt-3 leading-7 text-slate-300">
              Some claims involve more than one potentially responsible
              party, such as drivers, employers, property owners,
              contractors, product manufacturers, or commercial businesses.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 p-7">
            <h3 className="text-xl font-bold text-amber-400">
              Documenting losses
            </h3>

            <p className="mt-3 leading-7 text-slate-300">
              Injury claims can involve medical expenses, lost earnings,
              property damage, future care, pain, impairment, and other
              claimed losses depending on the facts and applicable law.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 p-7">
            <h3 className="text-xl font-bold text-amber-400">
              Dealing with insurance companies
            </h3>

            <p className="mt-3 leading-7 text-slate-300">
              Attorneys may communicate with insurers, analyze available
              coverage, respond to disputed liability, evaluate settlement
              offers, and advise clients about litigation when a dispute
              cannot be resolved.
            </p>
          </div>
        </div>
      </section>

      {/* HOW TO COMPARE */}
      <section className="border-y border-slate-800 bg-slate-900/50">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <div className="max-w-3xl">
            <p className="font-semibold uppercase tracking-[0.16em] text-amber-400">Comparing Attorneys</p>
            <h2 className="mt-3 text-3xl font-bold">How to Compare Personal Injury Lawyers in El Paso</h2>
            <p className="mt-4 leading-7 text-slate-300">The right lawyer for one injury claim may not be the right lawyer for another. When reviewing El Paso personal injury attorneys, consider the firm&apos;s experience with your type of accident, how the case will be staffed, how fees and case expenses are handled, and how the firm communicates with clients.</p>
          </div>
          <p className="mt-5 leading-7 text-slate-300">
            Before hiring an attorney, independently check licensing and
            available public disciplinary information through the{" "}
            <a
              href="https://www.texasbar.com/findalawyer"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-amber-400 underline underline-offset-4 hover:text-amber-300"
            >
              State Bar of Texas Find a Lawyer directory
            </a>
            . Directory listings and paid promotional placements do not
            establish an attorney's qualifications or suitability for your case.
          </p>
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-800 bg-slate-950 p-6"><h3 className="text-xl font-bold text-amber-400">Relevant case experience</h3><p className="mt-3 leading-7 text-slate-300">Look for attorneys who regularly handle the type of accident or injury involved in your claim, such as vehicle crashes, premises liability, or wrongful death.</p></div>
            <div className="rounded-2xl border border-slate-800 bg-slate-950 p-6"><h3 className="text-xl font-bold text-amber-400">Who will handle the case</h3><p className="mt-3 leading-7 text-slate-300">Ask whether an attorney, paralegal, or case manager will be your primary contact and who will make important decisions about the claim.</p></div>
            <div className="rounded-2xl border border-slate-800 bg-slate-950 p-6"><h3 className="text-xl font-bold text-amber-400">Fees and case expenses</h3><p className="mt-3 leading-7 text-slate-300">Review the written fee agreement, including the contingency percentage, responsibility for litigation expenses, and how costs are handled if there is no recovery.</p></div>
            <div className="rounded-2xl border border-slate-800 bg-slate-950 p-6"><h3 className="text-xl font-bold text-amber-400">Negotiation and litigation</h3><p className="mt-3 leading-7 text-slate-300">Consider the firm&apos;s experience evaluating insurance offers, preparing claims for litigation, and taking cases to court when necessary.</p></div>
            <div className="rounded-2xl border border-slate-800 bg-slate-950 p-6"><h3 className="text-xl font-bold text-amber-400">Communication</h3><p className="mt-3 leading-7 text-slate-300">Ask how often the firm provides updates, how questions are handled, and what response times a client should reasonably expect.</p></div>
          </div>
        </div>
      </section>

      {/* LOCAL EL PASO CONTEXT */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_.8fr]">
          <article>
            <p className="font-semibold uppercase tracking-[0.16em] text-amber-400">Local Context</p>
            <h2 className="mt-3 text-3xl font-bold">Personal Injury Claims in El Paso, Texas</h2>
            <p className="mt-5 text-lg leading-8 text-slate-300">Personal injury claims in El Paso can arise from crashes on major roads such as Interstate 10 and Loop 375, commercial vehicle collisions, unsafe property conditions, workplace-related incidents involving third parties, and other accidents. The facts of the incident determine which people, businesses, insurers, or other entities may be involved.</p>
            <p className="mt-5 text-lg leading-8 text-slate-300">Where a claim may be filed and which Texas rules apply can depend on where the accident occurred, where the parties are located, and the identity of the defendant. Claims involving governmental entities or other special circumstances can also involve additional procedures or deadlines. A Texas attorney can evaluate those issues based on the specific facts of a case.</p>
            <p className="mt-5 leading-7 text-slate-300">
              Learn more about potential filing deadlines in our{" "}
              <Link
                to="/guides/texas-car-accident-statute-of-limitations"
                className="font-semibold text-amber-400 underline underline-offset-4 hover:text-amber-300"
              >
                guide to Texas car accident filing deadlines
              </Link>
              . Deadlines for other personal injury claims can differ, so seek advice about your specific circumstances.
            </p>
            <div id="personal-injury-local-resources" className="mt-8 rounded-2xl border border-slate-800 bg-slate-900 p-6">
              <h3 className="text-xl font-bold text-amber-400">
                Local Records and Resources for El Paso Injury Claims
              </h3>

              <p className="mt-4 leading-7 text-slate-300">
                Whether an injury occurred in Central El Paso, the Eastside,
                the Westside, Horizon City, or another part of El Paso County,
                document the location, date, responding agency, and available
                incident or insurance reference numbers. For incidents involving
                New Mexico or other jurisdictions, tell your attorney exactly
                where the injury occurred so applicable legal requirements can
                be evaluated.
              </p>

              <ul className="mt-5 space-y-4 text-slate-300">
                <li>
                  <a href="https://epcounty.com/576/Records-Search"
                    target="_blank" rel="noopener noreferrer"
                    className="font-semibold text-amber-400 hover:underline">
                    El Paso County Records Search
                  </a>
                  : Find available public civil case information.
                </li>

                <li>
                  <a href="https://www.txdot.gov/data-maps/crash-reports-records.html"
                    target="_blank" rel="noopener noreferrer"
                    className="font-semibold text-amber-400 hover:underline">
                    TxDOT Crash Reports and Records
                  </a>
                  : Learn about obtaining eligible Texas crash reports.
                </li>

                <li>
                  <a href="https://www.tdi.texas.gov/consumer/get-help-with-an-insurance-complaint.html"
                    target="_blank" rel="noopener noreferrer"
                    className="font-semibold text-amber-400 hover:underline">
                    Texas Department of Insurance
                  </a>
                  : Explore help with insurance questions and complaints.
                </li>

                <li>
                  <Link to="/guides/how-to-get-texas-crash-report-el-paso/"
                    className="font-semibold text-amber-400 hover:underline">
                    How to Obtain a Texas Crash Report in El Paso
                  </Link>
                </li>

                <li>
                  <Link to="/guides/how-to-choose-a-lawyer-el-paso/"
                    className="font-semibold text-amber-400 hover:underline">
                    How to Choose an El Paso Lawyer
                  </Link>
                </li>

                <li>
                  <Link to="/guides/el-paso-traffic-crash-statistics/"
                    className="font-semibold text-amber-400 hover:underline">
                    El Paso Traffic Crash Statistics
                  </Link>
                </li>
              </ul>

              <p className="mt-5 text-sm leading-6 text-slate-400">
                These resources provide general information. They do not
                determine fault, establish filing deadlines, or replace advice
                from a qualified attorney.
              </p>
            </div>
          </article>
          <aside className="rounded-2xl border border-slate-800 bg-slate-900 p-7">
            <h2 className="text-xl font-bold text-amber-400">Start with the type of claim</h2>
            <p className="mt-4 leading-7 text-slate-300">If you already know what kind of accident is involved, use the focused directory pages to narrow your search.</p>
            <div className="mt-5 space-y-3">
              <Link to="/el-paso-car-accident-lawyers" className="block font-semibold text-white hover:text-amber-400">Car Accident Lawyers &rarr;</Link>
              <Link to="/el-paso-truck-accident-lawyers" className="block font-semibold text-white hover:text-amber-400">Truck Accident Lawyers &rarr;</Link>
              <Link to="/el-paso-motorcycle-accident-lawyers" className="block font-semibold text-white hover:text-amber-400">Motorcycle Accident Lawyers &rarr;</Link>
              <Link to="/el-paso-wrongful-death-lawyers" className="block font-semibold text-white hover:text-amber-400">Wrongful Death Lawyers &rarr;</Link>
            </div>
          </aside>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-12">
        <p className="font-semibold uppercase tracking-[0.16em] text-amber-400">
          Consumer Legal Resources
        </p>

        <h2 className="mt-3 text-3xl font-bold">
          Helpful Resources After an Accident in El Paso
        </h2>

        <p className="mt-4 max-w-3xl leading-7 text-slate-300">
          Understand practical next steps, important records,
          and insurance issues before speaking with an attorney.{" "}
          <Link to="/guides/what-to-do-after-slip-and-fall-el-paso/" className="font-semibold text-amber-400 hover:underline">
            Read our guide on what to do after a slip and fall in El Paso.
          </Link>{" "}
          Riding a motorcycle?{" "}
          <Link to="/guides/what-to-do-after-motorcycle-accident-el-paso/" className="font-semibold text-amber-400 hover:underline">
            What to Do After a Motorcycle Accident in El Paso.
          </Link>{" "}
          For families managing serious injuries,{" "}
          <Link to="/guides/catastrophic-injury-future-care-lost-income-el-paso/" className="font-semibold text-amber-400 hover:underline">
            learn how to document future care and lost income.
          </Link>
        </p>

        <p className="mt-4 leading-7 text-slate-300">
          <Link to="/es/abogados-de-accidentes-de-auto-el-paso/" lang="es" className="font-semibold text-amber-400 hover:underline">
            Información en español: accidentes de auto y cómo comparar abogados en El Paso.
          </Link>
        </p>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          <Link
            to="/guides/what-to-do-after-car-accident-el-paso/"
            className="rounded-2xl border border-slate-800 bg-slate-900 p-6 hover:border-amber-400"
          >
            <h3 className="text-xl font-bold text-amber-400">
              What to Do After a Car Accident
            </h3>
            <p className="mt-3 leading-7 text-slate-300">
              Review practical steps following a collision
              and prepare for conversations with insurers or attorneys.
            </p>
          </Link>

          <Link
            to="/guides/truck-accident-evidence-texas/"
            className="rounded-2xl border border-slate-800 bg-slate-900 p-6 hover:border-amber-400"
          >
            <h3 className="text-xl font-bold text-amber-400">
              Important Truck Accident Evidence
            </h3>
            <p className="mt-3 leading-7 text-slate-300">
              Learn about records and evidence that may
              be relevant to a commercial vehicle accident claim.
            </p>
          </Link>

          <Link
            to="/guides/uninsured-driver-accident-texas/"
            className="rounded-2xl border border-slate-800 bg-slate-900 p-6 hover:border-amber-400"
          >
            <h3 className="text-xl font-bold text-amber-400">
              Accidents Involving Uninsured Drivers
            </h3>
            <p className="mt-3 leading-7 text-slate-300">
              Explore insurance considerations and potential
              options following an uninsured driver accident.
            </p>
          </Link>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="text-3xl font-bold">
          Frequently Asked Questions About Personal Injury Lawyers in El Paso
        </h2>

        <div className="mt-8 space-y-5">
          {faqs.map((faq) => (
            <div
              key={faq.question}
              className="rounded-2xl border border-slate-800 bg-slate-900 p-6"
            >
              <h3 className="text-xl font-bold text-amber-400">
                {faq.question}
              </h3>

              <p className="mt-3 leading-7 text-slate-300">
                {faq.answer}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* LEAD FORM */}
      <section id="personal-injury-consultation" className="scroll-mt-8 border-t border-slate-800 bg-slate-900/50">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[.8fr_1.2fr]">
            <div>
              <p className="font-semibold uppercase tracking-[0.16em] text-amber-400">
                Connect With a Lawyer
              </p>

              <h2 className="mt-3 text-3xl font-bold">
                Looking for a personal injury attorney in El Paso?
              </h2>

              <p className="mt-4 leading-7 text-slate-300">
                Tell us what type of legal help you are looking for. Use the form to choose whether to share your inquiry with eligible participating firms or submit it to El Paso&apos;s Best Lawyers only. A referral or representation is not guaranteed.
              </p>
            </div>

            <div className="min-w-0 rounded-2xl border border-slate-800 bg-slate-950 p-3 sm:p-5 md:p-7">
              <LeadCaptureForm phoneOptional />
            </div>
          </div>
        </div>
      </section>

      {/* RELATED LINKS */}
      <section className="mx-auto max-w-6xl px-6 py-12">
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="text-xl font-bold">
            Related El Paso Legal Resources
          </h2>

          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              to="/el-paso-car-accident-lawyers"
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm hover:border-amber-400 hover:text-amber-400"
            >
              Car Accident Lawyers
            </Link>

            <Link
              to="/el-paso-truck-accident-lawyers"
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm hover:border-amber-400 hover:text-amber-400"
            >
              Truck Accident Lawyers
            </Link>

            <Link
              to="/el-paso-medical-malpractice-lawyers"
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm hover:border-amber-400 hover:text-amber-400"
            >
              Medical Malpractice Lawyers
            </Link>

            <Link
              to="/el-paso-slip-and-fall-lawyers"
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm hover:border-amber-400 hover:text-amber-400"
            >
              Slip and Fall Lawyers
            </Link>

            <Link
              to="/el-paso-dog-bite-lawyers"
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm hover:border-amber-400 hover:text-amber-400"
            >
              Dog Bite Lawyers
            </Link>

            <Link
              to="/el-paso-wrongful-death-lawyers"
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm hover:border-amber-400 hover:text-amber-400"
            >
              Wrongful Death Lawyers
            </Link>
          </div>
        </div>

        <p className="mt-8 text-sm leading-6 text-slate-500">
          El Paso&apos;s Best Lawyers is an attorney directory and is not a
          law firm. Information on this page is general and is not legal
          advice. Attorney listings and directory placement do not guarantee
          any particular result.
        </p>
      </section>
    </main>
  );
}
