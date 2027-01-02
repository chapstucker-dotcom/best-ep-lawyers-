import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';

const html = readFileSync('dist/index.html', 'utf8');
const initial = [...new Set([...html.matchAll(/(?:src|href)="\/assets\/([^"]+\.js)"/g)].map(m => m[1]))];
assert(initial.length > 0, 'No initial JavaScript assets found');

const buffers = initial.map(name => readFileSync('dist/assets/' + name));
const raw = buffers.reduce((sum, data) => sum + data.length, 0) / 1024;
const gzip = buffers.reduce((sum, data) => sum + gzipSync(data).length, 0) / 1024;
const summarySource = readFileSync('src/data/homepageGuideSummaries.ts', 'utf8');
const summaryMatch = summarySource.match(/export const homepageGuideSummaries = ([\s\S]+?);\s*$/);
assert(summaryMatch, 'Missing generated guide summaries');
const summaries = JSON.parse(summaryMatch[1]);
assert(summaries.length === 6, 'Expected six homepage guides');
for (const guide of summaries) {
  assert(html.includes('href="/guides/' + guide.slug + '/"'), 'Missing homepage guide: ' + guide.slug);
  assert(existsSync('dist/guides/' + guide.slug + '/index.html'), 'Missing guide HTML: ' + guide.slug);
}
const hero = [...html.matchAll(/<img\b[^>]*>/gi)].find(m => m[0].includes('data-epbl-hero="true"'))?.[0];
assert(hero && /fetchpriority="high"/i.test(hero), 'Homepage hero is not prioritized');
const signup = readFileSync('dist/signup/index.html', 'utf8');
assert(!signup.includes('data-epbl-hero="true"') && signup.includes('Loading secure registration...'), 'Signup shell contains unrelated homepage content');
const heroSrc = hero.match(/\bsrc="([^"]+)"/)?.[1];
assert(heroSrc && heroSrc.startsWith('/assets/') && existsSync('dist' + heroSrc), 'Missing hero asset');
assert(!buffers.some(data => data.toString('utf8').includes('After a collision, move out of active traffic')), 'Full legal article payload still in initial homepage JavaScript');

console.log('Homepage initial JS: ' + raw.toFixed(1) + ' KiB (baseline: 1134.5 KiB)');
console.log('Homepage initial JS gzip: ' + gzip.toFixed(1) + ' KiB (baseline: 311.8 KiB)');
console.log('Raw reduction: ' + (100*(1-raw/1134.5)).toFixed(1) + '%');
console.log('Gzip reduction: ' + (100*(1-gzip/311.8)).toFixed(1) + '%');
assert(raw <= 1050 && gzip <= 300, 'Homepage JavaScript budget exceeded (1050 KiB raw / 300 KiB gzip)');
const spanishMarker = 'En una comunidad fronteriza como El Paso';

assert(
    !buffers.some(data => data.toString('utf8').includes(spanishMarker)),
    'Spanish legal content is still included in initial homepage JavaScript'
);

assert(
    readdirSync('dist/assets')
        .filter(name => name.endsWith('.js'))
        .some(name => readFileSync('dist/assets/' + name, 'utf8').includes(spanishMarker)),
    'Deferred Spanish legal content is missing from the build'
);

console.log('PASS: SPANISH LEGAL CONTENT DEFERRED FROM HOMEPAGE');
const localCss = readdirSync('dist/assets')
    .filter(name => name.endsWith('.css'))
    .map(name => readFileSync('dist/assets/' + name, 'utf8'))
    .join('\n');

assert(!localCss.includes('fonts.googleapis.com'),
    'External render-blocking Google Fonts import remains');

assert(localCss.includes('Inter Variable'),
    'Local Inter font missing');

assert(localCss.includes('JetBrains Mono Variable'),
    'Local JetBrains Mono font missing');

assert(readdirSync('dist/assets').some(name => name.endsWith('.woff2')),
    'Local WOFF2 font assets missing');

console.log('PASS: LOCALLY HOSTED FONTS');
console.log('PASS: HOMEPAGE PERFORMANCE BUDGET, GUIDE LINKS AND HERO PRIORITY');


for (const name of ["scherr-legate-logo", "carter-law-logo"]) {
  const original = readFileSync("dist/attorneys/" + name + ".png");
  const optimized = readFileSync("dist/attorneys/" + name + "-card.webp");

  assert(optimized.toString("ascii", 0, 4) === "RIFF");
  assert(optimized.toString("ascii", 8, 12) === "WEBP");
  assert(optimized.length < original.length * 0.8);
}

console.log("PASS: OPTIMIZED FIRM CARD LOGOS AND ORIGINAL ASSETS PRESERVED");


assert(
  html.includes('<div id="root" data-ssr="homepage">'),
  'Homepage hydration marker missing'
);

const personalInjuryHtml = readFileSync(
  'dist/el-paso-personal-injury-lawyers/index.html',
  'utf8'
);

assert(
  personalInjuryHtml.includes('<div id="root" data-ssr="personal-injury">'),
  'Personal injury hydration marker missing'
);

console.log('PASS: SELECTIVE HYDRATION MARKERS');
