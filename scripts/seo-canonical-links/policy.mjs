export const origin = 'https://www.elpasosbestlawyers.com';

export function sitemapUrls(xml) {
  const urls = [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map(m => m[1].replace(/&amp;/g, '&').trim());
  if (!urls.length || new Set(urls).size !== urls.length) throw Error('Invalid sitemap: empty or duplicate loc entries');
  for (const url of urls) {
    const parsed = new URL(url);
    if (parsed.origin !== origin || parsed.search || parsed.hash) throw Error('Unexpected sitemap URL: ' + url);
  }
  return urls;
}

// Only exact public sitemap routes are eligible. Exclude all private and
// transactional route families even if accidentally added to the sitemap.
export function publicPaths(urls) {
  return urls.map(url => new URL(url).pathname).filter(p =>
    p !== '/' && p.endsWith('/') &&
    (/^\/el-paso-[a-z0-9-]+\/$/.test(p) ||
     /^\/guides\/(?:[a-z0-9-]+\/)?$/.test(p) ||
     /^\/es\/[a-z0-9-]+\/$/.test(p) ||
     ['/pricing/', '/for-law-firms/', '/featured-on-el-pasos-best-lawyers/',
      '/community-legal-resources/', '/legal-media/'].includes(p)));
}

// This function is deliberately self-contained: its source is also used in
// the client + SSR virtual module, with the same build-derived set.
export function normalizeLink(value, paths) {
  if (typeof value !== 'string') return value;
  const match = /^(https:\/\/www\.elpasosbestlawyers\.com)?(\/(?!\/)[^?#]*)([?#][\s\S]*)?$/.exec(value);
  if (!match) return value;
  const [, host = '', pathname, suffix = ''] = match;
  // Preserve all query-bearing pricing/firm sales links; do not touch checkout intent.
  if (suffix && (pathname === '/pricing' || pathname === '/for-law-firms')) return value;
  return paths.has(pathname + '/') ? host + pathname + '/' + suffix : value;
}

export function rewriteHtml(html, paths) {
  let count = 0;
  // Tokenize complete tags, skipping comments and raw-text elements. Only
  // the literal href attribute on an anchor is eligible (not data-href,
  // canonical/alternate metadata, scripts, JSON-LD or embedded text).
  const tags = /<!--[\s\S]*?-->|<(script|style|textarea|title)\b(?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/\1\s*>|<[a-z][a-z0-9:-]*(?=[\s/>])(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
  const attrs = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  const output = html.replace(tags, tag => {
    if (!/^<a(?=[\s/>])/i.test(tag)) return tag;
    return tag.replace(attrs, (attribute, name, double, single, bare) => {
      if (name.toLowerCase() !== 'href') return attribute;
      const value = double ?? single ?? bare;
      if (value === undefined) return attribute;
      const next = normalizeLink(value, paths);
      if (next === value) return attribute;
      count++;
      const eq = attribute.indexOf('=');
      const start = eq + 1 + (attribute.slice(eq+1).match(/^\s*/)?.[0].length ?? 0) + (double !== undefined || single !== undefined ? 1 : 0);
      return attribute.slice(0,start) + next + attribute.slice(start + value.length);
    });
  });
  return { html: output, count };
}
