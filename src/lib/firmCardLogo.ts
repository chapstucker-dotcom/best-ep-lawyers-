const cardLogos = new Map<string, string>([
  ["/attorneys/scherr-legate-logo.png", "/attorneys/scherr-legate-logo-card.webp"],
  ["/attorneys/carter-law-logo.png", "/attorneys/carter-law-logo-card.webp"],
]);

export function getFirmCardLogo(source: string): string {
  const localPath = source.replace(
    /^https:\/\/(?:www\.)?elpasosbestlawyers\.com(?=\/)/i,
    ""
  );

  return cardLogos.get(localPath) ?? source;
}
