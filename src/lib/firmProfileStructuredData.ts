const site = "https://www.elpasosbestlawyers.com";

export function normalizeFirmWebsite(value?: string | null) {
  if (!value?.trim()) return undefined;
  try {
    const url = new URL(value.trim());
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) return undefined;
    return url.href;
  } catch {
    return undefined;
  }
}

export function buildFirmProfileSchema(
  id: string,
  name: string,
  description: string,
  website?: string | null
) {
  const canonical = site + "/firm/" + id;
  const firmId = canonical + "#firm";
  const webpageId = canonical + "#webpage";
  const url = normalizeFirmWebsite(website);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": webpageId,
        url: canonical,
        name: name.trim(),
        ...(description.trim() ? { description: description.trim() } : {}),
        isPartOf: { "@id": site + "/#website" },
        publisher: { "@id": site + "/#organization" },
        mainEntity: { "@id": firmId }
      },
      {
        "@type": "LegalService",
        "@id": firmId,
        name: name.trim(),
        ...(description.trim() ? { description: description.trim() } : {}),
        ...(url ? { url } : {}),
        mainEntityOfPage: { "@id": webpageId }
      }
    ]
  };
}

export function serializeFirmProfileSchema(schema: ReturnType<typeof buildFirmProfileSchema>) {
  return JSON.stringify(schema).replace(/</g, "\\u003c");
}
