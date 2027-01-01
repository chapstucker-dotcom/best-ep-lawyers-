import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const site = "https://www.elpasosbestlawyers.com";
const result = await build({ entryPoints:["src/data/articles.ts"], bundle:true, write:false, format:"esm", platform:"node", logLevel:"silent" });
const { articles } = await import("data:text/javascript;base64,"+Buffer.from(result.outputFiles[0].contents).toString("base64"));
const sitemap = readFileSync("dist/sitemap.xml","utf8");
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
const expected = new Map(articles.map(a=>[site+"/guides/"+a.slug+"/",a]));
if(expected.size!==articles.length) throw Error("Duplicate article slug");
for(const url of expected.keys()) if(!urls.includes(url)) throw Error("Missing guide sitemap URL: "+url);
let count=0;

for(const url of urls){
  const pathname=new URL(url).pathname;
  const html=readFileSync(join("dist",pathname.replace(/^\/+/, ""), "index.html"),"utf8");
  const matches=[...html.matchAll(/<script\b(?=[^>]*\bid="guide-article-schema")[^>]*>([\s\S]*?)<\/script>/g)];
  const article=expected.get(url);
  if(!article){
    if(matches.length) throw Error("Guide schema leaked onto "+url);
    continue;
  }
  if(matches.length!==1 || !matches[0][0].includes('type="application/ld+json"')) throw Error("Missing/duplicate guide JSON-LD: "+url);
  const data=JSON.parse(matches[0][1]);
  const graph=data["@graph"];
  if(data["@context"]!=="https://schema.org" || !Array.isArray(graph) || graph.length!==3) throw Error("Invalid guide graph: "+url);
  function node(type,id){
    const found=graph.filter(n=>n["@type"]===type && n["@id"]===url+id);
    if(found.length!==1) throw Error("Invalid "+type+": "+url);
    return found[0];
  }
  const a=node("Article","#article");
  const p=node("WebPage","#webpage");
  const b=node("BreadcrumbList","#breadcrumb");
  if(a.url!==url || a.headline!==article.title || a.description!==article.metaDescription ||
     a.inLanguage!=="en-US" || a.dateModified!==article.updatedAt || a.datePublished!==article.publishedAt ||
     a.author?.["@id"]!==site+"/#organization" || a.author?.name!=="El Paso\u0027s Best Lawyers" ||
     a.publisher?.["@id"]!==site+"/#organization" || a.mainEntityOfPage?.["@id"]!==p["@id"] ||
     p.url!==url || p.name!==article.title || p.description!==article.metaDescription ||
     p.inLanguage!=="en-US" || p.isPartOf?.["@id"]!==site+"/#website" ||
     p.mainEntity?.["@id"]!==a["@id"] || p.breadcrumb?.["@id"]!==b["@id"]) throw Error("Guide metadata mismatch: "+url);
  const crumbs=b.itemListElement;
  if(!Array.isArray(crumbs) || crumbs.length!==3 ||
     crumbs.some((c,i)=>c["@type"]!=="ListItem" || c.position!==i+1 || c.item!==[site+"/",site+"/guides/",url][i] || c.name!==["Home","Guides",article.title][i])) throw Error("Breadcrumb mismatch: "+url);
  count++;
}
if(count!==expected.size) throw Error("Incomplete article schema coverage");
console.log("PASS: "+count+" articles with static Article, WebPage and BreadcrumbList graphs");
console.log("PASS: accurate dates, canonical IDs, organization references and no schema leakage across "+urls.length+" sitemap pages");
