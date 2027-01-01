import { readFileSync } from "node:fs";
import { join } from "node:path";

const site="https://www.elpasosbestlawyers.com";

const urls=[...readFileSync("dist/sitemap.xml","utf8")
  .matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);

if(new Set(urls).size!==urls.length) {
  throw Error("Duplicate sitemap URL");
}

const expected=urls.filter(
  url=>/^\/el-paso-[a-z0-9-]+\/$/.test(new URL(url).pathname)
);

const source=[...readFileSync("public/sitemap.xml","utf8")
  .matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map(m=>m[1])
  .filter(url=>/^\/el-paso-[a-z0-9-]+\/$/.test(new URL(url).pathname));

if(expected.sort().join("|")!==source.sort().join("|")) {
  throw Error("Practice-area sitemap coverage mismatch");
}

function decode(s) {
  return s.replace(/&(?:amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);/gi,t=>{
    const k=t.slice(1,-1).toLowerCase();
    if(k.startsWith("#x")) return String.fromCodePoint(parseInt(k.slice(2),16));
    if(k.startsWith("#")) return String.fromCodePoint(Number(k.slice(1)));
    return {amp:"&",lt:"<",gt:">",quot:'"',apos:"'"}[k];
  });
}

let count=0;

for(const url of urls) {
  const pathname=new URL(url).pathname;
  const html=readFileSync(
    join("dist",pathname.replace(/^\/+/, ""),"index.html"),"utf8"
  );

  const scripts=[...html.matchAll(
    /<script\b(?=[^>]*\bid="practice-area-schema")[^>]*>([\s\S]*?)<\/script>/g
  )];

  if(!expected.includes(url)) {
    if(scripts.length) throw Error("Practice-area schema leaked onto "+url);
    continue;
  }

  const fail=()=>{throw Error("Practice-area graph mismatch: "+url);};

  if(scripts.length!==1 ||
    !scripts[0][0].includes('type="application/ld+json"')) fail();

  const data=JSON.parse(scripts[0][1]);
  const graph=data["@graph"];

  if(data["@context"]!=="https://schema.org" ||
    !Array.isArray(graph) || graph.length!==2) fail();

  const p=graph.find(n=>n["@type"]==="WebPage");
  const b=graph.find(n=>n["@type"]==="BreadcrumbList");
  const h=[...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];

  const name=decode(
    h[0]?.[1]?.replace(/<!--[\s\S]*?-->/g,"").replace(/<[^>]+>/g,"")??""
  ).trim().replace(/\s+/g," ");

  if(
    h.length!==1 || !p || !b || !name ||
    p.name!==name ||
    p["@id"]!==url+"#webpage" ||
    p.url!==url ||
    p.inLanguage!=="en-US" ||
    p.isPartOf?.["@id"]!==site+"/#website" ||
    p.publisher?.["@id"]!==site+"/#organization" ||
    p.breadcrumb?.["@id"]!==url+"#breadcrumb" ||
    b["@id"]!==url+"#breadcrumb" ||
    !html.includes('rel="canonical" href="'+url+'"')
  ) fail();

  const crumbs=b.itemListElement;

  if(!Array.isArray(crumbs) || crumbs.length!==2 ||
    crumbs.some((c,i)=>
      c["@type"]!=="ListItem" ||
      c.position!==i+1 ||
      c.name!==["Home",name][i] ||
      c.item!==[site+"/",url][i]
    )) fail();

  const types=[...html.matchAll(
    /<script\b(?=[^>]*\btype="application\/ld\+json")[^>]*>([\s\S]*?)<\/script>/gi
  )].flatMap(m=>{
    const d=JSON.parse(m[1]);
    return Array.isArray(d)?d:d["@graph"]??[d];
  }).flatMap(n=>n["@type"]??[]);

  if(
    types.filter(t=>t==="WebPage").length!==1 ||
    types.filter(t=>t==="BreadcrumbList").length!==1 ||
    types.some(t=>["FAQPage","LegalService","AggregateRating","Article"].includes(t))
  ) fail();

  count++;
}

if(count!==expected.length || count===0) {
  throw Error("Incomplete practice-area schema coverage");
}

console.log("PASS: "+count+" practice-area WebPage and BreadcrumbList graphs");
console.log("PASS: heading, canonical and entity consistency; no duplicate or leaked practice schema across "+urls.length+" sitemap pages");
