import { useEffect } from "react";
import LeadCaptureForm from "../components/LeadCaptureForm";
import PracticeAreaFirmDirectory from "../components/PracticeAreaFirmDirectory";
import type { PracticeAreaPageData } from "../data/practiceAreaPages";

﻿export default function TruckAccidentLawyers() {
  const faqs = [
    {
      q: "How do I choose a truck accident lawyer in El Paso?",
      a: "Compare experience with commercial vehicle collisions, serious injuries, trucking-company investigations, disputed responsibility, insurance negotiations, and litigation. Confirm that the firm handles your specific type of truck accident claim.",
    },
    {
      q: "How much does a truck accident lawyer cost?",
      a: "Ask whether the firm offers a contingency-fee agreement, how attorney fees are calculated, and who is responsible for investigation and litigation expenses. Review the written fee agreement before hiring an attorney.",
    },
    {
      q: "What makes truck accident cases different from car accident cases?",
      a: "Truck accident cases can involve commercial carriers, federal and state trucking regulations, commercial insurance policies, driver records, vehicle maintenance records, electronic logging data, and multiple potentially responsible parties.",
    },
    {
      q: "Who may be responsible for an El Paso truck accident?",
      a: "Depending on the facts, potentially responsible parties may include the truck driver, trucking company, freight carrier, maintenance contractor, cargo company, or another business involved in the operation of the commercial vehicle.",
    },
    {
      q: "What evidence can be important after a commercial truck crash?",
      a: "Evidence may include police reports, photographs, witness statements, electronic logging information, driver qualification records, maintenance records, inspection records, dash-camera footage, electronic vehicle data, medical records, and insurance information.",
    },
    {
      q: "How much is a truck accident case worth?",
      a: "There is no standard value for a truck accident claim. Potential compensation depends on factors such as liability, the severity of the injuries, medical expenses, lost income, long-term impairment, available insurance coverage, and other damages.",
    },
    {
      q: "How long do I have to file a truck accident lawsuit in Texas?",
      a: "Texas generally applies a two-year limitations period to many personal injury claims, but exceptions and other deadlines may apply. A lawyer can evaluate the deadline that applies to a particular case.",
    },
  ];

  const caseTypes = [
    "18-Wheeler Accidents",
    "Semi-Truck Collisions",
    "Commercial Vehicle Crashes",
    "Driver Fatigue Cases",
    "Unsafe Lane Changes",
    "Rear-End Truck Collisions",
    "Jackknife Accidents",
    "Cargo and Load Accidents",
    "Truck Maintenance Failures",
    "Wrongful Death Claims",
  ];

  const relatedPages = [
    {
      label: "Truck Accident Evidence Checklist",
      href: "/guides/truck-accident-evidence-texas/",
    },
    {
      label: "How to Get a Texas Crash Report",
      href: "/guides/how-to-get-texas-crash-report-el-paso/",
    },
    {
      label: "Personal Injury Lawyers",
      href: "/el-paso-personal-injury-lawyers/",
    },
    {
      label: "Car Accident Lawyers",
      href: "/el-paso-car-accident-lawyers/",
    },
    {
      label: "18-Wheeler Accident Lawyers",
      href: "/el-paso-18-wheeler-accident-lawyer/",
    },
    {
      label: "Semi-Truck Accident Lawyers",
      href: "/el-paso-semi-truck-accident-lawyer/",
    },
    {
      label: "Motorcycle Accident Lawyers",
      href: "/el-paso-motorcycle-accident-lawyers/",
    },
    {
      label: "Wrongful Death Lawyers",
      href: "/el-paso-wrongful-death-lawyers/",
    },
  ];

  const truckAccidentDirectoryPage: PracticeAreaPageData = {
    path: "/el-paso-truck-accident-lawyers",
    shortTitle: "Truck Accident",
    title: "Truck Accident Lawyers in El Paso, TX",
    description:
      "Compare El Paso truck accident lawyers handling 18-wheeler collisions, commercial trucking crashes, catastrophic injuries, wrongful death claims, and commercial insurance disputes.",
    metaDescription:
      "Compare El Paso truck accident lawyers for commercial vehicle crashes, serious injuries and insurance claims. Explore local firms and request legal assistance.",
    heroText:
      "Compare El Paso truck accident attorneys handling 18-wheeler crashes, commercial vehicle collisions, serious injuries, wrongful death, and trucking insurance disputes.",
    topics: caseTypes,
    overview: [
      "Truck accident cases can involve commercial carriers, federal and state trucking regulations, commercial insurance policies, driver records, vehicle maintenance records, electronic logging data, and multiple potentially responsible parties.",
      "An investigation may involve the truck driver, motor carrier, commercial insurer, maintenance contractors, freight companies, cargo companies, and other parties involved in operating or maintaining the vehicle.",
      "Important evidence can include electronic logging information, driver qualification records, inspection and maintenance records, photographs, video, witness statements, police reports, electronic vehicle data, medical records, and insurance information.",
    ],
    whenToHire: [
      "You were injured in a crash involving an 18-wheeler, semi-truck, tractor trailer, or other commercial vehicle.",
      "The collision caused serious injuries, hospitalization, surgery, permanent impairment, or a death.",
      "The trucking company or insurer is requesting a statement, release, or quick settlement.",
      "Important evidence such as electronic logs, dash-camera footage, vehicle data, or maintenance records may need to be preserved.",
      "Fault is disputed or multiple companies may share responsibility for the crash.",
    ],
    localContent: [
      "El Paso is a major commercial transportation corridor with significant truck traffic traveling Interstate 10, Loop 375, Zaragoza Road, and routes connecting Texas with New Mexico and international trade crossings.",
      "Truck crashes in and around El Paso may involve interstate carriers, cross-border freight, commercial insurers, maintenance contractors, cargo companies, and other businesses connected to the operation of the vehicle.",
      "The exact roadway, carrier records, driver history, vehicle condition, electronic data, available video, and insurance coverage can materially affect how a truck accident claim is investigated.",
    ],
    faqs: faqs.map((faq) => ({
      question: faq.q,
      answer: faq.a,
    })),
    relatedPages: [
      { label: "Personal Injury", path: "/el-paso-personal-injury-lawyers" },
      { label: "Car Accident", path: "/el-paso-car-accident-lawyers" },
      { label: "18-Wheeler Accident", path: "/el-paso-18-wheeler-accident-lawyer" },
      { label: "Semi-Truck Accident", path: "/el-paso-semi-truck-accident-lawyer" },
      { label: "Motorcycle Accident", path: "/el-paso-motorcycle-accident-lawyers" },
      { label: "Wrongful Death", path: "/el-paso-wrongful-death-lawyers" },
    ],
    lastUpdated: "August 11, 2026",
  };

  useEffect(() => {
    const title =
      "Truck Accident Lawyers in El Paso, TX | El Paso's Best Lawyers";
    const description =
      "Compare El Paso truck accident lawyers for commercial vehicle crashes, serious injuries and insurance claims. Explore local firms and request legal assistance.";
    const canonical =
      "https://www.elpasosbestlawyers.com/el-paso-truck-accident-lawyers/";

    const previousTitle = document.title;
    document.title = title;

    const upsertMeta = (name: string, content: string) => {
      let tag = document.querySelector<HTMLMetaElement>(
        `meta[name="${name}"]`
      );

      if (!tag) {
        tag = document.createElement("meta");
        tag.name = name;
        document.head.appendChild(tag);
      }

      tag.content = content;
    };

    const upsertProperty = (property: string, content: string) => {
      let tag = document.querySelector<HTMLMetaElement>(
        `meta[property="${property}"]`
      );

      if (!tag) {
        tag = document.createElement("meta");
        tag.setAttribute("property", property);
        document.head.appendChild(tag);
      }

      tag.content = content;
    };

    upsertMeta("description", description);
    upsertMeta("robots", "index, follow");
    upsertProperty("og:type", "website");
    upsertProperty("og:title", title);
    upsertProperty("og:description", description);
    upsertProperty("og:url", canonical);
    upsertProperty("og:site_name", "El Paso's Best Lawyers");

    let canonicalTag =
      document.querySelector<HTMLLinkElement>('link[rel="canonical"]');

    if (!canonicalTag) {
      canonicalTag = document.createElement("link");
      canonicalTag.rel = "canonical";
      document.head.appendChild(canonicalTag);
    }

    canonicalTag.href = canonical;

    const schemaId = "truck-accident-seo-schema";
    document.getElementById(schemaId)?.remove();

    const schema = document.createElement("script");
    schema.id = schemaId;
    schema.type = "application/ld+json";
    schema.text = JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebPage",
          "@id": canonical,
          url: canonical,
          name: title,
          description,
          isPartOf: {
            "@type": "WebSite",
            name: "El Paso's Best Lawyers",
            url: "https://www.elpasosbestlawyers.com/",
          },
          breadcrumb: {
            "@id": `${canonical}#breadcrumb`,
          },
        },
        {
          "@type": "BreadcrumbList",
          "@id": `${canonical}#breadcrumb`,
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: "Home",
              item: "https://www.elpasosbestlawyers.com/",
            },
            {
              "@type": "ListItem",
              position: 2,
              name: "Personal Injury",
              item:
                "https://www.elpasosbestlawyers.com/el-paso-personal-injury-lawyers/",
            },
            {
              "@type": "ListItem",
              position: 3,
              name: "Truck Accident Lawyers",
              item: canonical,
            },
          ],
        },
        {
          "@type": "FAQPage",
          mainEntity: faqs.map((faq) => ({
            "@type": "Question",
            name: faq.q,
            acceptedAnswer: {
              "@type": "Answer",
              text: faq.a,
            },
          })),
        },
      ],
    });

    document.head.appendChild(schema);

    return () => {
      document.title = previousTitle;
      document.getElementById(schemaId)?.remove();
    };
  }, []);

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#0f172a",
        color: "white",
        fontFamily: "Arial, sans-serif",
      }}
    >
      {/* HERO */}
      <section
        style={{
          padding: "80px 24px",
          borderBottom: "1px solid #1e293b",
        }}
      >
        <div
          style={{
            maxWidth: "1100px",
            margin: "0 auto",
          }}
        >
          <div
            style={{
              display: "inline-block",
              background: "#fbbf24",
              color: "#0f172a",
              padding: "8px 16px",
              borderRadius: "999px",
              fontWeight: "bold",
              marginBottom: "24px",
            }}
          >
            EL PASO TRUCK ACCIDENT LAWYERS
          </div>

          <h1
            style={{
              fontSize: "clamp(42px, 7vw, 64px)",
              color: "#fbbf24",
              marginBottom: "24px",
              lineHeight: 1.1,
            }}
          >
            Truck Accident Lawyers in El Paso, TX
          </h1>

          <p
            style={{
              fontSize: "22px",
              color: "#cbd5e1",
              lineHeight: 1.8,
              maxWidth: "900px",
            }}
          >
            Compare El Paso truck accident lawyers handling 18-wheeler
            collisions, commercial trucking crashes, catastrophic injuries,
            wrongful death claims, and commercial insurance disputes
            throughout El Paso County.
          </p>

          <div className="mt-8 flex flex-wrap gap-4">
            <a
              href="#truck-accident-firms"
              className="rounded-xl bg-amber-400 px-6 py-3 font-bold text-slate-950 hover:bg-amber-300"
            >
              Compare Truck Accident Lawyers
            </a>
            <a
              href="#truck-accident-consultation"
              className="rounded-xl border border-amber-400 px-6 py-3 font-semibold text-amber-400 hover:bg-amber-400 hover:text-slate-950"
            >
              Request Legal Assistance
            </a>
          </div>
        </div>
      </section>

      {/* LIVE FIRM DIRECTORY */}
      <section style={{ padding: "60px 24px" }}>
        <div
          style={{
            maxWidth: "1100px",
            margin: "0 auto",
          }}
        >
          <h2
            style={{
              fontSize: "42px",
              color: "#fbbf24",
              marginBottom: "16px",
            }}
          >
            Compare El Paso Truck Accident Law Firms
          </h2>

          <p
            style={{
              color: "#cbd5e1",
              fontSize: "18px",
              lineHeight: 1.8,
              marginBottom: "30px",
              maxWidth: "900px",
            }}
          >
            Review participating El Paso firms that identify truck accidents or
            related personal injury matters as areas of practice.
          </p>

          <PracticeAreaFirmDirectory page={truckAccidentDirectoryPage} />
        </div>
      </section>

      <section
        id="truck-accident-consultation"
        className="scroll-mt-24 border-y border-slate-700 bg-slate-900"
      >
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-bold text-amber-400">
              Get Help Finding a Truck Accident Attorney
            </h2>
            <p className="mt-5 leading-8 text-slate-300">
              Tell us about your truck accident and the type of legal
              assistance you are seeking. You can choose whether to
              share your inquiry with eligible participating firms
              or submit it to El Paso&apos;s Best Lawyers only.
            </p>
            <p className="mt-4 text-sm leading-6 text-slate-400">
              El Paso&apos;s Best Lawyers is an attorney directory,
              not a law firm. A referral, consultation or legal
              representation is not guaranteed.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-700 bg-slate-950 p-6">
            <LeadCaptureForm practiceArea="Truck Accident" phoneOptional />
          </div>
        </div>
      </section>

      {/* SEO CONTENT */}
      <section style={{ padding: "40px 24px 80px" }}>
        <div
          style={{
            maxWidth: "1100px",
            margin: "0 auto",
          }}
        >
          <h2
            style={{
              fontSize: "42px",
              color: "#fbbf24",
              marginBottom: "30px",
            }}
          >
            Truck Accident Cases in El Paso
          </h2>

          <div
            style={{
              color: "#cbd5e1",
              fontSize: "19px",
              lineHeight: 1.9,
            }}
          >
            <p style={{ marginBottom: "28px" }}>
              El Paso is a major commercial transportation corridor with
              significant truck traffic traveling Interstate 10, Loop 375,
              Zaragoza Road, and routes connecting Texas with New Mexico and
              international trade crossings. Collisions involving tractor
              trailers and other commercial vehicles can cause severe and
              life-changing injuries.
            </p>

            <p style={{ marginBottom: "28px" }}>
              Truck accident cases can be more complicated than ordinary
              passenger-vehicle collisions. An investigation may involve the
              truck driver, motor carrier, commercial insurer, maintenance
              contractors, freight companies, cargo companies, and other
              parties involved in operating or maintaining the vehicle.
            </p>

            <p style={{ marginBottom: "28px" }}>
              Important evidence can include electronic logging information,
              driver qualification records, inspection and maintenance records,
              photographs, video, witness statements, police reports,
              electronic vehicle data, medical records, and insurance
              information.
            </p>

            <p style={{ marginBottom: "28px" }}>
              If you have been injured in a truck, semi-truck or 18-wheeler
              crash, our{" "}
              <a href="/guides/truck-accident-evidence-texas/" className="font-semibold text-amber-400 underline underline-offset-4 hover:text-amber-300">
                truck accident evidence checklist
              </a>{" "}
              explains records you can save, how to identify a carrier and
              what commercial records an attorney may need to preserve.
            </p>

            <p style={{ marginBottom: "28px" }}>
              People injured in serious commercial truck crashes may face
              hospitalization, surgery, rehabilitation, lost income, permanent
              impairment, and substantial future medical needs. Fatal trucking
              collisions may also result in wrongful death claims by eligible
              surviving family members.
            </p>
          </div>
        </div>
      </section>

      {/* CASE TYPES */}
      <section style={{ padding: "0 24px 80px" }}>
        <div
          style={{
            maxWidth: "1100px",
            margin: "0 auto",
          }}
        >
          <h2
            style={{
              fontSize: "42px",
              color: "#fbbf24",
              marginBottom: "30px",
            }}
          >
            Common Types of Truck Accident Claims
          </h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
              gap: "16px",
            }}
          >
            {caseTypes.map((item) => (
              <div
                key={item}
                style={{
                  background: "#111827",
                  border: "1px solid #1e293b",
                  borderRadius: "14px",
                  padding: "20px",
                  color: "#e2e8f0",
                  fontWeight: "bold",
                }}
              >
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* RELATED PAGES */}
      <section style={{ padding: "0 24px 80px" }}>
        <div
          style={{
            maxWidth: "1100px",
            margin: "0 auto",
          }}
        >
          <h2
            style={{
              fontSize: "36px",
              color: "#fbbf24",
              marginBottom: "24px",
            }}
          >
            Related Injury Lawyers and Legal Guides
          </h2>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "14px",
            }}
          >
            {relatedPages.map((link) => (
              <a
                key={link.href}
                href={link.href}
                style={{
                  border: "1px solid #fbbf24",
                  color: "#fbbf24",
                  padding: "12px 16px",
                  borderRadius: "10px",
                  textDecoration: "none",
                  fontWeight: "bold",
                }}
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section style={{ padding: "0 24px 80px" }}>
        <div
          style={{
            maxWidth: "1100px",
            margin: "0 auto",
          }}
        >
          <h2
            style={{
              fontSize: "42px",
              color: "#fbbf24",
              marginBottom: "30px",
            }}
          >
            Frequently Asked Questions
          </h2>

          <div
            style={{
              display: "grid",
              gap: "20px",
            }}
          >
            {faqs.map((faq) => (
              <div
                key={faq.q}
                style={{
                  background: "#111827",
                  border: "1px solid #1e293b",
                  borderRadius: "18px",
                  padding: "28px",
                }}
              >
                <h3
                  style={{
                    color: "#fbbf24",
                    marginBottom: "14px",
                    fontSize: "24px",
                  }}
                >
                  {faq.q}
                </h3>

                <p
                  style={{
                    color: "#cbd5e1",
                    lineHeight: 1.8,
                    fontSize: "18px",
                  }}
                >
                  {faq.a}
                </p>
              </div>
            ))}
          </div>

          <p
            style={{
              color: "#94a3b8",
              marginTop: "36px",
              fontSize: "14px",
            }}
          >
            Last updated: August 11, 2026
          </p>
        </div>
      </section>
    </main>
  );
}