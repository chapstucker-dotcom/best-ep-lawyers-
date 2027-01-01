const site = "https://www.elpasosbestlawyers.com";

export default function PracticeAreaStructuredData({
  path,
  name,
  language = "en-US"
}: {
  path: string;
  name: string;
  language?: "en-US" | "es-US";
}) {
  const canonical = site + path.replace(/\/+$/, "") + "/";
  const spanish = language === "es-US";
  const heading = name.trim().replace(/\s+/g, " ");
  const breadcrumbId = canonical + "#breadcrumb";

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": canonical + "#webpage",
        url: canonical,
        name: heading,
        inLanguage: language,
        isPartOf: { "@id": site + "/#website" },
        publisher: { "@id": site + "/#organization" },
        breadcrumb: { "@id": breadcrumbId }
      },
      {
        "@type": "BreadcrumbList",
        "@id": breadcrumbId,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: spanish ? "Inicio" : "Home", item: site + "/" },
          { "@type": "ListItem", position: 2, name: heading, item: canonical }
        ]
      }
    ]
  };

  return (
    <script id={spanish ? "spanish-legal-schema" : "practice-area-schema"} type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }} />
  );
}
