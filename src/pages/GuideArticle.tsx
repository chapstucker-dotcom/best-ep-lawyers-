import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react';
import Footer from '@/components/Footer';
import { articles, getArticleBySlug } from '@/data/articles';
import { useSeo } from '../hooks/use-seo';

const additionalPracticeResources: Record<string, { intro: string; links: [string, string][] }> = {
  "how-to-choose-a-lawyer-el-paso": {
    "intro": "Start with the practice area that matches your situation.",
    "links": [
      [
        "Personal injury legal resources",
        "/el-paso-personal-injury-lawyers/"
      ],
      [
        "Criminal defense legal resources",
        "/el-paso-criminal-defense-lawyers/"
      ]
    ]
  },
  "el-paso-traffic-crash-statistics": {
    "intro": "Explore local legal information relevant to different types of traffic injuries.",
    "links": [
      [
        "Personal injury claims",
        "/el-paso-personal-injury-lawyers/"
      ],
      [
        "Motorcycle accidents",
        "/el-paso-motorcycle-accident-lawyers/"
      ],
      [
        "Commercial truck accidents",
        "/el-paso-truck-accident-lawyers/"
      ],
      [
        "T-bone and side-impact accidents",
        "/el-paso-t-bone-accident-lawyers/"
      ]
    ]
  },
  "what-to-do-after-car-accident-el-paso": {
    "intro": "Explore additional information based on the injuries or collision circumstances involved.",
    "links": [
      [
        "Personal injury claims",
        "/el-paso-personal-injury-lawyers/"
      ],
      [
        "Wrong-way accidents",
        "/el-paso-wrong-way-accident-lawyers/"
      ],
      [
        "Sideswipe accidents",
        "/el-paso-sideswipe-accident-lawyers/"
      ],
      [
        "Lane-change accidents",
        "/el-paso-lane-change-accident-lawyers/"
      ],
      [
        "Merging accidents",
        "/el-paso-merging-accident-lawyers/"
      ],
      [
        "Failure-to-yield accidents",
        "/el-paso-failure-to-yield-accident-lawyers/"
      ],
      [
        "Red-light accidents",
        "/el-paso-red-light-accident-lawyers/"
      ]
    ]
  },
  "how-to-get-texas-crash-report-el-paso": {
    "intro": "If you were injured, explore information about documenting losses and comparing legal assistance.",
    "links": [
      [
        "El Paso personal injury resources",
        "/el-paso-personal-injury-lawyers/"
      ]
    ]
  },
  "truck-accident-evidence-texas": {
    "intro": "Explore more focused information about commercial trucking collisions.",
    "links": [
      [
        "Semi-truck accident resources",
        "/el-paso-semi-truck-accident-lawyer/"
      ],
      [
        "18-wheeler accident resources",
        "/el-paso-18-wheeler-accident-lawyer/"
      ]
    ]
  },
  "catastrophic-injury-future-care-lost-income-el-paso": {
    "intro": "Depending on how the injury occurred, these additional resources may help you identify relevant legal assistance.",
    "links": [
      [
        "Personal injury legal resources",
        "/el-paso-personal-injury-lawyers/"
      ],
      [
        "Truck accident legal resources",
        "/el-paso-truck-accident-lawyers/"
      ],
      [
        "Motorcycle accident legal resources",
        "/el-paso-motorcycle-accident-lawyers/"
      ]
    ]
  }
};

export default function GuideArticle() {
  const { slug } = useParams();
  const article = getArticleBySlug(slug);
  const isSafetyGuide = article?.slug === "el-paso-bicycle-pedestrian-safety";

  const accidentTopics = [
    "Car Accidents",
    "Personal Injury",
    "Truck Accidents",
    "Wrongful Death",
    "Uber & Lyft Accidents",
  ];

  const relatedArticles = article?.relatedGuideSlugs
    ? article.relatedGuideSlugs.flatMap((relatedSlug) => {
        const related = getArticleBySlug(relatedSlug);
        return related && related.slug !== article.slug ? [related] : [];
      })
    : article
    ? articles
        .filter((candidate) =>
          candidate.slug !== article.slug &&
          (
            candidate.topic === article.topic ||
            (
              accidentTopics.includes(article.topic) &&
              accidentTopics.includes(candidate.topic)
            )
          )
        )
        .sort((a, b) =>
          Number(b.topic === article.topic) -
          Number(a.topic === article.topic)
        )
        .slice(0, 3)
    : [];

  useSeo({
    appendBrand: !article?.seoTitle,
    title: article
      ? (article.seoTitle ?? `${article.title} | El Paso's Best Lawyers`)
      : "Guide Not Found | El Paso's Best Lawyers",
    description: article
      ? article.metaDescription
      : "The requested legal guide could not be found on El Paso's Best Lawyers.",
    path: article
      ? `/guides/${article.slug}/`
      : slug
        ? `/guides/${slug}`
        : '/guides',
    robots: article ? 'index, follow' : 'noindex, nofollow',
    canonical: Boolean(article),
  });


  if (!article) {
    return (
      <div className="min-h-screen bg-gray-50 p-10 text-center">
        <h1 className="text-3xl font-bold text-[#0F2A43]">
          Guide not found
        </h1>

        <Link
          to="/guides/"
          className="mt-6 inline-block font-semibold text-[#1FA8A1]"
        >
          Browse all guides
        </Link>
      </div>
    );
  }

  const contextualResources = additionalPracticeResources[article.slug];

  const site = "https://www.elpasosbestlawyers.com";
  const canonicalUrl = site + "/guides/" + article.slug + "/";
  const organizationId = site + "/#organization";
  const guideSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": canonicalUrl + "#webpage",
        url: canonicalUrl,
        name: article.title,
        description: article.metaDescription,
        inLanguage: "en-US",
        isPartOf: { "@id": site + "/#website" },
        mainEntity: { "@id": canonicalUrl + "#article" },
        breadcrumb: { "@id": canonicalUrl + "#breadcrumb" },
      },
      {
        "@type": "Article",
        "@id": canonicalUrl + "#article",
        url: canonicalUrl,
        headline: article.title,
        description: article.metaDescription,
        inLanguage: "en-US",
        dateModified: article.updatedAt,
        ...(article.publishedAt ? { datePublished: article.publishedAt } : {}),
        author: {
          "@type": "Organization",
          "@id": organizationId,
          name: "El Paso\u0027s Best Lawyers",
          url: site + "/",
        },
        publisher: { "@id": organizationId },
        mainEntityOfPage: { "@id": canonicalUrl + "#webpage" },
      },
      {
        "@type": "BreadcrumbList",
        "@id": canonicalUrl + "#breadcrumb",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: site + "/" },
          { "@type": "ListItem", position: 2, name: "Guides", item: site + "/guides/" },
          { "@type": "ListItem", position: 3, name: article.title, item: canonicalUrl },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
          <Link to="/" className="font-bold text-[#0F2A43]">
            El Paso&apos;s Best Lawyers
          </Link>

          <Link
            to="/guides/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F2A43] hover:text-[#1FA8A1]"
          >
            <ArrowLeft className="h-4 w-4" />
            All Guides
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-12">
        <nav aria-label="Breadcrumb" className="mb-8 text-sm text-gray-500">
          <Link to="/" className="hover:text-[#1FA8A1]">
            Home
          </Link>

          <span className="mx-2">/</span>

          <Link to="/guides/" className="hover:text-[#1FA8A1]">
            Guides
          </Link>

          <span className="mx-2">/</span>

          <span aria-current="page">{article.title}</span>
        </nav>

        <article className="rounded-2xl bg-white p-7 shadow-sm md:p-10">
          <script
            id="guide-article-schema"
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(guideSchema).replace(/</g, "\\u003c") }}
          />
          <p className="mb-3 text-sm font-bold uppercase tracking-[0.2em] text-[#1FA8A1]">
            {article.topic} · {article.readTime}
          </p>

          <h1 className="text-4xl font-bold leading-tight text-[#0F2A43] md:text-5xl">
            {article.title}
          </h1>

          <p className="mt-5 text-lg leading-8 text-gray-600">
            {article.summary}
          </p>

          {article.slug === "unpaid-wages-el-paso-texas" && (
            <p className="mt-4">
              <Link to="/es/abogados-de-derecho-laboral-el-paso/" lang="es" className="font-semibold underline">
                Información en español: salarios no pagados y derechos laborales en El Paso
              </Link>
            </p>
          )}

          {article.slug === "uninsured-driver-accident-texas" && (
            <p className="mt-4">
              <Link
                to="/el-paso-uninsured-motorist-lawyers/"
                className="font-semibold text-[#0F2A43] underline underline-offset-4 hover:text-[#1FA8A1]"
              >
                Compare El Paso Uninsured and Underinsured Motorist Lawyers
              </Link>
            </p>
          )}

          {["what-to-do-after-car-accident-el-paso", "how-to-get-texas-crash-report-el-paso"].includes(article.slug) && (
            <p className="mt-4 text-sm leading-6 text-slate-700">
              Was your vehicle struck from the side? Explore our{" "}
              <Link
                to="/el-paso-t-bone-accident-lawyers/"
                className="font-semibold text-[#0F2A43] underline underline-offset-4 hover:text-[#1FA8A1]"
              >
                El Paso T-bone and side-impact accident resources
              </Link>
              {" "}for evidence, insurance and attorney consultation guidance.
            </p>
          )}

          {["what-to-do-after-car-accident-el-paso", "how-to-get-texas-crash-report-el-paso", "uninsured-driver-accident-texas"].includes(article.slug) && (
            <p className="mt-4">
              <Link to="/es/abogados-de-accidentes-de-auto-el-paso/" lang="es" className="font-semibold text-[#0F2A43] underline underline-offset-4 hover:text-[#1FA8A1]">
                Información en español: accidentes de auto y opciones de ayuda legal en El Paso
              </Link>
            </p>
          )}

          {[
            "prepare-first-family-law-consultation-el-paso",
            "texas-child-custody-conservatorship-basics",
            "how-to-file-for-divorce-texas-el-paso",
            "how-to-modify-child-custody-child-support-texas-el-paso"
          ].includes(article.slug) && (
            <p className="mt-4">
              <Link to="/es/abogados-de-derecho-familiar-el-paso/" lang="es" className="font-semibold underline">
                Información en español: derecho familiar y opciones legales en El Paso
              </Link>
            </p>
          )}

          {["how-to-choose-a-criminal-defense-lawyer-el-paso", "what-to-do-after-arrest-el-paso"].includes(article.slug) && (
            <p className="mt-4 text-sm leading-6 text-slate-700">
              Already on community supervision? Explore our{" "}
              <Link to="/el-paso-probation-violation-lawyers/" className="font-semibold text-[#0F2A43] underline underline-offset-4">
                El Paso probation violation legal resources
              </Link>
              {" "}for information about revocation, court notices and preparing for legal assistance.
            </p>
          )}

          {["how-to-choose-a-criminal-defense-lawyer-el-paso", "what-to-do-after-arrest-el-paso"].includes(article.slug) && (
            <p className="mt-4">
              <Link to="/es/abogados-de-defensa-penal-el-paso/" lang="es" className="font-semibold underline">
                Información en español: defensa penal y opciones legales en El Paso
              </Link>
            </p>
          )}

          {article.slug === "how-to-choose-an-immigration-lawyer-el-paso" && (
            <p className="mt-4">
              <Link to="/es/abogados-de-inmigracion-el-paso/" lang="es" className="font-semibold underline">
                Información en español: abogados y recursos de inmigración en El Paso
              </Link>
            </p>
          )}

          <p className="mt-3 text-sm text-gray-500">
            {article.publishedAt && article.publishedAt !== article.updatedAt && (
              <>Published {new Date(article.publishedAt + "T12:00:00").toLocaleDateString("en-US")} {" | "}</>
            )}
            {article.publishedAt === article.updatedAt ? "Published" : "Updated"}{" "}
            {new Date(
              `${article.updatedAt}T12:00:00`
            ).toLocaleDateString('en-US')}
          </p>

          <div className="my-8 rounded-xl border-l-4 border-[#F5B800] bg-amber-50 p-5 text-sm leading-6 text-amber-950">
            <strong>Important:</strong> This guide provides general
            educational information, not legal advice. Deadlines and legal
            outcomes depend on the facts.
          </div>

          {!isSafetyGuide && article.slug !== "el-paso-traffic-crash-statistics" && (
          <div className="mb-8 rounded-xl border border-slate-200 bg-slate-50 p-5">
            <h2 className="text-xl font-bold text-[#0F2A43]">
              Find legal help in El Paso
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-600">
              Explore local attorney profiles, compare relevant experience,
              and learn how to prepare for a consultation.
            </p>

            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                to={`${article.relatedPracticeArea.path.replace(/\/+$/, "")}/`}
                className="inline-flex items-center gap-2 rounded-lg bg-[#F5B800] px-5 py-3 font-bold text-[#0F2A43] hover:brightness-95"
              >
                {article.relatedPracticeArea.label}
                <ArrowRight className="h-4 w-4" />
              </Link>

              <a
                href="/guides/#consultation-preparation"
                className="inline-flex items-center rounded-lg border border-[#0F2A43] px-5 py-3 font-semibold text-[#0F2A43] hover:bg-white"
              >
                Prepare for a consultation
              </a>
            </div>

            <p className="mt-3 text-xs leading-5 text-slate-600">
              El Paso&apos;s Best Lawyers is a legal directory, not a law firm.
              Confirm fees, availability and representation directly with
              the attorney.
            </p>
          </div>
          )}

          {["what-to-do-after-car-accident-el-paso", "how-to-get-texas-crash-report-el-paso", "what-to-do-after-motorcycle-accident-el-paso"].includes(article.slug) && (
            <p className="mb-8 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700">
              For local context, read our{" "}
              <Link to="/guides/el-paso-traffic-crash-statistics/" className="font-semibold text-[#0F2A43] underline underline-offset-4">
                El Paso Traffic Crash Statistics: 2023–2025
              </Link>{" "}report using official TxDOT city data.
            </p>
          )}

          <div className="space-y-9">
            {article.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="mb-4 text-2xl font-bold text-[#0F2A43]">
                  {section.heading}
                </h2>

                <div className="space-y-4 text-base leading-8 text-gray-700">
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>

                {section.table && (
                  <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200" tabIndex={0} role="region" aria-label={section.table.caption}>
                    <table className="w-full min-w-[520px] border-collapse text-left text-sm text-slate-700">
                      <caption className="caption-top bg-slate-50 p-3 text-left text-sm text-slate-600">{section.table.caption}</caption>
                      <thead className="bg-[#0F2A43] text-white">
                        <tr>
                          {section.table.headers.map((header) => (
                            <th key={header} scope="col" className="px-3 py-3 font-semibold">{header}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {section.table.rows.map((row) => (
                          <tr key={row[0]} className="border-t border-slate-200">
                            {row.map((value, index) => index === 0 ? (
                              <th key={index} scope="row" className="px-3 py-3 font-semibold">{value}</th>
                            ) : (
                              <td key={index} className="px-3 py-3 tabular-nums">{value}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {section.bullets && (
                  <ul className="mt-4 list-disc space-y-2 pl-6 leading-7 text-gray-700">
                    {section.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          <div className="my-10 rounded-xl bg-[#0F2A43] p-7 text-white">
            <h2 className="text-2xl font-bold">
              {isSafetyGuide ? "More local legal resources" : "Need to compare lawyers for this issue?"}
            </h2>

            <p className="mt-2 text-gray-200">
              {isSafetyGuide ? "If you need more information after a crash, explore these free resources." : article.relatedPracticeArea.path === "/"
                ? "Explore El Paso attorneys and law firms across practice areas."
                : "Browse El Paso attorneys and law firms in the related practice area."}
            </p>

            <Link
              to={`${article.relatedPracticeArea.path.replace(/\/+$/, "")}/`}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#F5B800] px-5 py-3 font-bold text-[#0F2A43] hover:brightness-95"
            >
              {article.relatedPracticeArea.label}
              <ArrowRight className="h-4 w-4" />
            </Link>

            {contextualResources && (
              <section
                id="guide-contextual-practice-links"
                aria-labelledby="guide-contextual-practice-heading"
                className="mt-6 border-t border-white/20 pt-5"
              >
                <h3 id="guide-contextual-practice-heading" className="font-bold">
                  Related legal resources
                </h3>

                <p className="mt-2 text-sm leading-6 text-gray-200">
                  {contextualResources.intro}
                </p>

                <div className="mt-4 flex flex-wrap gap-x-5 gap-y-3">
                  {contextualResources.links.map(([label, href]) => (
                    <Link
                      key={href}
                      to={href}
                      className="text-sm font-semibold text-white underline underline-offset-4 hover:text-amber-300"
                    >
                      {label}
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {isSafetyGuide && (
              <div className="mt-5 flex flex-wrap gap-4 text-sm font-semibold">
                <Link to="/el-paso-pedestrian-accident-lawyers/" className="underline">Pedestrian accident information</Link>
                <Link to="/el-paso-personal-injury-lawyers/" className="underline">Personal injury information</Link>
                <Link to="/community-legal-resources/" className="underline">Community legal resources</Link>
              </div>
            )}
          </div>

          {article.faqs.length > 0 && (
            <section>
              <h2 className="mb-5 text-2xl font-bold text-[#0F2A43]">
                Frequently Asked Questions
              </h2>

              <div className="space-y-4">
                {article.faqs.map((faq) => (
                  <div
                    key={faq.question}
                    className="rounded-xl border border-gray-200 p-5"
                  >
                    <h3 className="font-bold text-[#0F2A43]">
                      {faq.question}
                    </h3>

                    <p className="mt-2 leading-7 text-gray-700">
                      {faq.answer}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {relatedArticles.length > 0 && (
            <section
              aria-labelledby="related-guides-heading"
              className="mt-10 border-t pt-7"
            >
              <h2
                id="related-guides-heading"
                className="mb-4 text-2xl font-bold text-[#0F2A43]"
              >
                Related Texas legal guides
              </h2>

              <div className="grid gap-4 sm:grid-cols-2">
                {relatedArticles.map((related) => (
                  <Link
                    key={related.slug}
                    to={`/guides/${related.slug}/`}
                    className="rounded-xl border border-slate-200 p-5 hover:border-teal-600"
                  >
                    <p className="text-xs font-semibold text-teal-700">
                      {related.topic}
                    </p>
                    <h3 className="mt-2 font-bold text-[#0F2A43]">
                      {related.title}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-slate-600">
                      {related.summary}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <section className="mt-10 border-t pt-7">
            <h2 className="mb-4 text-xl font-bold text-[#0F2A43]">
              Primary sources
            </h2>

            <ul className="space-y-3 text-sm">
              {article.sources.map((source) => (
                <li key={source.url}>
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 font-semibold text-[#116d69] hover:underline"
                  >
                    {source.name}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </article>
      </main>

      <Footer />
    </div>
  );
}