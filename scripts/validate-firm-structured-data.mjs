import { readFileSync } from "node:fs";
import { join } from "node:path";

const site = "https://www.elpasosbestlawyers.com";
const metadata = JSON.parse(readFileSync("src/data/firmSeoMetadata.json", "utf8"));
const expected = new Set(Object.keys(metadata).map(id => site + "/firm/" + id));
const urls = [...readFileSync("dist/sitemap.xml","utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);

if (new Set(urls).size !== urls.length) throw Error("Duplicate sitemap URL");

for (const url of expected) {
  if (!urls.includes(url)) throw Error("Missing firm sitemap URL: " + url);
}

const escape = value => String(value)
  .replace(/&/g,"&amp;")
  .replace(/</g,"&lt;")
  .replace(/>/g,"&gt;")
  .replace(/"/g,"&quot;")
  .replace(/'/g,"&#39;");

let count = 0;

for (const url of urls) {
  const pathname = new URL(url).pathname;
  const html = readFileSync(join("dist",pathname.replace(/^\/+/, ""),"index.html"),"utf8");
  const matches = [...html.matchAll(/<script\b(?=[^>]*\bid="firm-profile-schema")[^>]*>([\s\S]*?)<\/script>/g)];

  if (!expected.has(url)) {
    if (matches.length) throw Error("Firm schema leaked onto " + url);
    continue;
  }

  const fail = () => { throw Error("Firm graph mismatch: " + url); };

  if (matches.length !== 1 ||
      !matches[0][0].includes('type="application/ld+json"')) fail();

  const data = JSON.parse(matches[0][1]);
  const graph = data["@graph"];

  if (data["@context"] !== "https://schema.org" ||
      !Array.isArray(graph) || graph.length !== 2) fail();

  const p = graph.find(n=>n["@type"]==="WebPage");
  const f = graph.find(n=>n["@type"]==="LegalService");
  const id = pathname.split("/").pop();

  if (!p || !f ||
      p["@id"] !== url+"#webpage" ||
      p.url !== url ||
      f["@id"] !== url+"#firm" ||
      p.mainEntity?.["@id"] !== f["@id"] ||
      f.mainEntityOfPage?.["@id"] !== p["@id"] ||
      p.isPartOf?.["@id"] !== site+"/#website" ||
      p.publisher?.["@id"] !== site+"/#organization" ||
      !f.name || f.name !== p.name ||
      !f.description || f.description !== p.description ||
      !html.includes('<main data-firm-seo="'+id+'">') ||
      !html.includes("<h1>"+escape(f.name)+"</h1>") ||
      !html.includes("<p>"+escape(f.description)+"</p>") ||
      !html.includes('rel="canonical" href="'+url+'"')) fail();

  const allowed = [
    "@type","@id","name","description","url","mainEntityOfPage"
  ];

  if (Object.keys(f).some(key=>!allowed.includes(key))) fail();

  if (f.url &&
      (!["https:","http:"].includes(new URL(f.url).protocol) ||
      !html.includes('href="'+escape(f.url)+'"'))) fail();

  count++;
}

if (count !== expected.size) throw Error("Incomplete firm schema coverage");

console.log("PASS: "+count+" approved firm profiles with separate WebPage and LegalService identities");
console.log("PASS: public content, canonical URLs, no unverified schema fields or leakage across "+urls.length+" sitemap pages");
