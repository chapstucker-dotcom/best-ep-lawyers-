import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sitemapUrls, publicPaths, normalizeLink, rewriteHtml } from './policy.mjs';
const paths = new Set(publicPaths(sitemapUrls(readFileSync('public/sitemap.xml','utf8'))));
const url = '/el-paso-divorce-lawyers';
assert(paths.has(url+'/'));
for (const [value, expected] of [
  [url,url+'/'],[url+'/',url+'/'],[url+'?a=1#x',url+'/?a=1#x'],
  ['https://www.elpasosbestlawyers.com'+url,'https://www.elpasosbestlawyers.com'+url+'/'],
  ['/guides','/guides/'],['/pricing?plan=expert','/pricing?plan=expert'],
  ['/signup','/signup'],['/firm/bill-d-hicks','/firm/bill-d-hicks'],
  ['/dashboard','/dashboard'],['/api/send-lead','/api/send-lead'],
  ['https://example.com'+url,'https://example.com'+url],['//example.com'+url,'//example.com'+url],
  ['../guides','../guides'],['#search','#search'],['/','/'],[undefined,undefined],
]) assert.equal(normalizeLink(value,paths),expected);
const obj = {pathname:url,search:'?source=test'};
assert.equal(normalizeLink(obj,paths),obj);
const sample = '<!-- <a href="'+url+'"> -->' +
  '<script>const x=\'<a href="'+url+'">\'</script>' +
  '<link rel="canonical" href="'+url+'">' +
  '<div title=\'<a href="'+url+'">\'></div>' +
  '<a title=\'href="'+url+'"\' data-href="'+url+'" href = "'+url+'?x=1&amp;y=2">one</a>' +
  "<A HREF='"+url+"'>two</A><a href="+url+">three</a>";
const result = rewriteHtml(sample,paths);
assert.equal(result.count,3);
assert(result.html.includes('href = "'+url+'/?x=1&amp;y=2"'));
assert(result.html.includes('data-href="'+url+'"'));
assert(result.html.includes('<link rel="canonical" href="'+url+'">'));
assert(result.html.includes('<script>const x=\'<a href="'+url+'">\'</script>'));
assert.equal(rewriteHtml(result.html,paths).count,0);
console.log('PASS: exact canonical policy and static HTML tests');

if (!process.argv.includes('--policy-only')) {
  const { transformLinks } = await import('./plugin.mjs');
  const code = `"use client";
import { Link as RouterLink, NavLink, Route } from "react-router-dom";
const data = { path: "${url}" };
const Component = () => <><RouterLink to="${url}" /><NavLink to={data.path} />
  <a href={data.path} /><a href="${url}" /><a href="/signup" />
  <Route path="${url}" /><Other to="${url}" /><link href="${url}" rel="canonical" />
  <RouterLink to={"/firm/bill-d-hicks"} /><RouterLink to={"/pricing?plan=expert"} /></>;
`;
  const transformed = transformLinks(code,'sample.tsx',paths)?.code;
  assert(transformed?.startsWith('"use client";'));
  assert(transformed.includes('to="'+url+'/"'));
  assert(transformed.includes('href="'+url+'/"'));
  assert(transformed.includes('to={__epblNormalizePublicLink((data.path))}'));
  assert(transformed.includes('href={__epblNormalizePublicLink((data.path))}'));
  assert(transformed.includes('path: "'+url+'"'));
  assert(transformed.includes('<Route path="'+url+'"'));
  assert(transformed.includes('<Other to="'+url+'"'));
  assert(transformed.includes('<link href="'+url+'"'));
  assert(transformed.includes('href="/signup"'));
  assert(transformed.includes('to={"/firm/bill-d-hicks"}'));
  assert(transformed.includes('to={"/pricing?plan=expert"}'));
  console.log('PASS: JSX transform and protected link/route fixtures');
}
