import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const cwd = process.cwd();
const dist = join(cwd, 'dist');
const exclusiveIds = ['bill-d-hicks','carter-law-firm','cesar-ornelas-injury-law','labinoti-law-firm','lozano-meza-law-firm','scherr-legate-pllc'];
const professionalProfiles = {
  'julie-aaron-law': { path: '/el-paso-criminal-defense-lawyers/', label: 'El Paso Criminal Defense Lawyers' },
  'jm-munoz-law-firm': { path: '/el-paso-civil-litigation-lawyers/', label: 'El Paso Civil Litigation Lawyers' },
  'dunham-jones': { path: '/el-paso-criminal-defense-lawyers/', label: 'El Paso Criminal Defense Lawyers' },
  'nava-law-texas': { path: '/el-paso-criminal-defense-lawyers/', label: 'El Paso Criminal Defense Lawyers' },
  'bieganowski-law-group': { path: '/el-paso-personal-injury-lawyers/', label: 'El Paso Personal Injury Lawyers' }
};
const profileMetadata = JSON.parse(readFileSync(join(cwd, 'src/data/firmSeoMetadata.json'), 'utf8'));
const professionalIds = Object.keys(professionalProfiles);
const ids = [...exclusiveIds, ...professionalIds];
if (Object.keys(profileMetadata).sort().join('|') !== [...ids].sort().join('|')) {
  throw new Error('Firm SEO metadata does not match the approved generation list');
}
for (const id of professionalIds) {
  const expected = professionalProfiles[id];
  const actual = profileMetadata[id].related;
  if (!actual || actual.path !== expected.path || actual.label !== expected.label) {
    throw new Error('Professional profile link mismatch: ' + id);
  }
}
const professionalFirms = JSON.parse(readFileSync(join(cwd,'src/data/seoFirmSnapshot.json'),'utf8'));
const bundle = join(cwd, '.seo-firm-pages-temp.mjs');
const base = 'https://www.elpasosbestlawyers.com';
const escapeHtml = value => String(value ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const meta = (html, selector, replacement, label) => {
  const matches = html.match(selector) ?? [];
  if (matches.length !== 1) throw new Error(`Expected exactly one ${label}; found ${matches.length}`);
  return html.replace(selector, () => replacement);
};
try {
  await build({ stdin:{contents:'export * from "./src/data/exclusiveShowcases.ts"; export * from "./src/lib/firmProfileStructuredData.ts";',resolveDir:cwd,sourcefile:'firm-schema-entry.ts',loader:'ts'}, bundle:true, platform:'node', format:'esm', outfile:bundle, logLevel:'silent', external:[] });
  const { getLocalExclusiveShowcase, getLocalShowcasePracticeAreaLink, buildFirmProfileSchema, normalizeFirmWebsite, serializeFirmProfileSchema } = await import(pathToFileURL(bundle).href + `?v=${Date.now()}`);
  const template = readFileSync(join(dist,'index.html'),'utf8');
  for (const id of ids) {
    let firm;
    let related;

    if (professionalIds.includes(id)) {
      const matches = professionalFirms.filter(item => item.id === id);
      if (matches.length !== 1) throw new Error(`Professional profile missing or duplicated: ${id}`);
      const record = matches[0];

      const plan = record.plan_key ?? record.plan ?? 'free';
      if (plan !== 'free' || record.featured || record.exclusive ||
          (id !== 'julie-aaron-law' && record.verified !== true)) {
        throw new Error(`Unexpected professional profile placement: ${id}`);
      }

      firm = {
        ...record,
        categories: record.categories?.length ? record.categories : [record.category].filter(Boolean),
        description: record.bio
      };

      related = professionalProfiles[id];
    } else {
      const showcase = getLocalExclusiveShowcase(id);
      if (!showcase || showcase.id !== id) throw new Error(`Showcase missing or mismatched: ${id}`);
      firm = showcase.firm;
      related = getLocalShowcasePracticeAreaLink(id);
    }
    if (typeof firm.name !== 'string' || !firm.name.trim() || typeof firm.description !== 'string' || !firm.description.trim()) throw new Error(`Missing firm name/description: ${id}`);
    const name = firm.name.trim();
    const { title, description } = profileMetadata[id];
    if (!title || !description || !title.includes('El Paso')) {
      throw new Error('Invalid local firm metadata: ' + id);
    }
    const profileDescription = firm.description.trim();
    const website = normalizeFirmWebsite(firm.website);
    const schema = serializeFirmProfileSchema(buildFirmProfileSchema(id, name, profileDescription, firm.website));
    const canonical = `${base}/firm/${id}`;
    const categories = Array.isArray(firm.categories) ? firm.categories.filter(v=>typeof v==='string') : [];
    const specialties = Array.isArray(firm.specialties) ? firm.specialties.filter(v=>typeof v==='string') : [];
    const address = id === 'julie-aaron-law'
      ? 'El Paso, Texas - Office visits by appointment only'
      : [firm.address,firm.city,firm.state,firm.zip_code].filter(v=>typeof v==='string' && v.trim()).join(', ');
    let html = template;
    html = meta(html, /<title>[\s\S]*?<\/title>/gi, `<title>${escapeHtml(title)}</title>`, 'title');
    html = meta(html, /<meta\s+name="description"\s+content="[\s\S]*?"\s*\/>/gi, `<meta name="description" content="${escapeHtml(description)}" />`, 'description');
    html = meta(html, /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/gi, `<link rel="canonical" href="${escapeHtml(canonical)}" />`, 'canonical');
    for (const [property,value] of [['og:url',canonical],['og:title',title],['og:description',description]]) {
      html = meta(html, new RegExp(`<meta\\s+property="${property}"\\s+content="[\\s\\S]*?"\\s*\\/>`,'gi'), `<meta property="${property}" content="${escapeHtml(value)}" />`,property);
    }
    for (const [property,value] of [['twitter:title',title],['twitter:description',description]]) {
      html = meta(html, new RegExp(`<meta\\s+name="${property}"\\s+content="[\\s\\S]*?"\\s*\\/>`,'gi'), `<meta name="${property}" content="${escapeHtml(value)}" />`,property);
    }
    const content = `<main data-firm-seo="${escapeHtml(id)}"><h1>${escapeHtml(name)}</h1><p>${escapeHtml(profileDescription)}</p>${website?`<p><a href="${escapeHtml(website)}">Firm website</a></p>`:""}${address?`<p>${escapeHtml(address)}</p>`:''}${categories.length?`<h2>Practice areas</h2><p>${escapeHtml(categories.join(', '))}</p>`:''}${specialties.length?`<h2>Legal services</h2><p>${escapeHtml(specialties.join(', '))}</p>`:''}${related?`<nav aria-label="Related practice area"><a href="${escapeHtml(related.path)}">${escapeHtml(related.label)}</a></nav>`:""}<script type="application/ld+json" id="firm-profile-schema">${schema}</script></main>`;
    html = meta(html, /<div id="root"(?: data-ssr="homepage")?>[\s\S]*?<\/div>(?=\s*<script|\s*<\/body>)/g, `<div id="root">${content}</div>`, 'root');
    const outdir = join(dist,'firm',id);
    mkdirSync(outdir,{recursive:true});
    writeFileSync(join(outdir,'index.html'),html);
    console.log(`Firm SEO: ${id}`);
  }
} finally { rmSync(bundle,{force:true}); }