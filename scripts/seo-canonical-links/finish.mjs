import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { sitemapUrls, publicPaths, rewriteHtml } from './policy.mjs';

const source = sitemapUrls(readFileSync('public/sitemap.xml','utf8'));
const distXml = readFileSync('dist/sitemap.xml','utf8');
const urls = sitemapUrls(distXml);
const paths = new Set(publicPaths(source));
if (source.some(url => !urls.includes(url))) throw Error('Generated sitemap lost a source URL');
let count = 0, files = 0;
const changes = [];
for (const url of urls) {
  const pathname = new URL(url).pathname;
  const file = join(resolve('dist'), pathname.replace(/^\//,''), 'index.html');
  const original = readFileSync(file,'utf8');
  const canonical = [...original.matchAll(/<link\b[^>]*\brel=["']canonical["'][^>]*>/gi)];
  if (canonical.length !== 1 || canonical[0][0].match(/\bhref=["']([^"']+)["']/i)?.[1] !== url)
    throw Error('Generated canonical mismatch: ' + url);
  const output = rewriteHtml(original,paths);
  if (output.count) {
    changes.push([file,output.html]);
    count += output.count;
    files++;
  }
}
for (const [file,html] of changes) writeFileSync(file,html,'utf8');
for (const url of urls) {
  const file = join(resolve('dist'),new URL(url).pathname.replace(/^\//,''),'index.html');
  if (rewriteHtml(readFileSync(file,'utf8'),paths).count) throw Error('Unnormalized anchor: ' + url);
}
if (readFileSync('dist/sitemap.xml','utf8') !== distXml) throw Error('Sitemap changed');
console.log('PASS: ' + urls.length + ' sitemap pages, matching canonical tags, zero eligible slashless anchors');
console.log('Static HTML fallback corrected ' + count + ' anchors across ' + files + ' pages');
