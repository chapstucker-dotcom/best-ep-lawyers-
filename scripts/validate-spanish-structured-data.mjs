import { readFileSync } from "node:fs";
import { join } from "node:path";

const site="https://www.elpasosbestlawyers.com";

const pairs={
  "/es/abogados-de-accidentes-de-auto-el-paso/":"/el-paso-car-accident-lawyers/",
  "/es/abogados-de-inmigracion-el-paso/":"/el-paso-immigration-lawyers/",
  "/es/abogados-de-defensa-penal-el-paso/":"/el-paso-criminal-defense-lawyers/",
  "/es/abogados-de-derecho-familiar-el-paso/":"/el-paso-family-lawyers/",
  "/es/abogados-de-derecho-laboral-el-paso/":"/el-paso-employment-lawyers/"
};

const urls=[...readFileSync("dist/sitemap.xml","utf8")
  .matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);

const expected=Object.keys(pairs).map(p=>site+p);
const actual=urls.filter(u=>new URL(u).pathname.startsWith("/es/"));

if(
  new Set(urls).size!==urls.length ||
  actual.sort().join("|")!==expected.sort().join("|")
) {
  throw Error("Spanish sitemap inventory mismatch");
}

function page(path) {
  return readFileSync(
    join("dist",path.replace(/^\/+/, ""),"index.html"),
    "utf8"
  );
}

function alternates(html,sp,en) {
  const links=[...html.matchAll(/<link\b[^>]*>/gi)].map(m=>m[0]);

  for(const [lang,url] of [["es-US",sp],["en-US",en]]) {
    if(
      links.filter(l=>
        l.includes('rel="alternate"') &&
        l.includes('hreflang="'+lang+'"') &&
        l.includes('href="'+url+'"')
      ).length!==1
    ) {
      throw Error("Missing/duplicate hreflang: "+lang+" "+url);
    }
  }
}

function decode(s) {
  return s.replace(
    /&(?:amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);/gi,
    t=>{
      const k=t.slice(1,-1).toLowerCase();

      if(k.startsWith("#x")) {
        return String.fromCodePoint(parseInt(k.slice(2),16));
      }

      if(k.startsWith("#")) {
        return String.fromCodePoint(Number(k.slice(1)));
      }

      return {amp:"&",lt:"<",gt:">",quot:'"',apos:"'"}[k];
    }
  );
}

let count=0;

for(const url of urls) {
  const path=new URL(url).pathname;
  const html=page(path);

  const matches=[...html.matchAll(
    /<script\b(?=[^>]*\bid="spanish-legal-schema")[^>]*>([\s\S]*?)<\/script>/g
  )];

  if(!Object.prototype.hasOwnProperty.call(pairs,path)) {
    if(matches.length) {
      throw Error("Spanish schema leaked onto "+url);
    }
    continue;
  }

  const fail=()=>{
    throw Error("Spanish graph mismatch: "+url);
  };

  if(
    matches.length!==1 ||
    !matches[0][0].includes('type="application/ld+json"') ||
    !/<html\b[^>]*\blang="es"/i.test(html) ||
    !/<main\b[^>]*\blang="es"/i.test(html) ||
    !html.includes('rel="canonical" href="'+url+'"') ||
    html.includes('id="practice-area-schema"')
  ) fail();

  const data=JSON.parse(matches[0][1]);
  const graph=data["@graph"];

  if(
    data["@context"]!=="https://schema.org" ||
    !Array.isArray(graph) ||
    graph.length!==2
  ) fail();

  const p=graph.find(n=>n["@type"]==="WebPage");
  const b=graph.find(n=>n["@type"]==="BreadcrumbList");

  const h=[...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];

  const name=decode(
    h[0]?.[1]?.replace(/<!--[\s\S]*?-->/g,"").replace(/<[^>]+>/g,"")??""
  ).trim().replace(/\s+/g," ");

  if(
    h.length!==1 || !name || !p || !b ||
    p.name!==name ||
    p.inLanguage!=="es-US" ||
    p["@id"]!==url+"#webpage" ||
    p.url!==url ||
    p.isPartOf?.["@id"]!==site+"/#website" ||
    p.publisher?.["@id"]!==site+"/#organization" ||
    p.breadcrumb?.["@id"]!==url+"#breadcrumb" ||
    b["@id"]!==url+"#breadcrumb"
  ) fail();

  const crumbs=b.itemListElement;

  if(
    !Array.isArray(crumbs) ||
    crumbs.length!==2 ||
    crumbs.some((c,i)=>
      c["@type"]!=="ListItem" ||
      c.position!==i+1 ||
      c.name!==["Inicio",name][i] ||
      c.item!==[site+"/",url][i]
    )
  ) fail();

  const types=[...html.matchAll(
    /<script\b(?=[^>]*\btype="application\/ld\+json")[^>]*>([\s\S]*?)<\/script>/gi
  )].flatMap(m=>{
    const d=JSON.parse(m[1]);
    return Array.isArray(d)?d:d["@graph"]??[d];
  }).flatMap(n=>n["@type"]??[]);

  if(
    types.filter(t=>t==="WebPage").length!==1 ||
    types.filter(t=>t==="BreadcrumbList").length!==1 ||
    types.some(t=>["FAQPage","LegalService","Article","AggregateRating"].includes(t))
  ) fail();

  const english=site+pairs[path];

  if(!urls.includes(english)) {
    throw Error("English counterpart missing: "+english);
  }

  alternates(html,url,english);
  alternates(page(pairs[path]),url,english);

  count++;
}

if(count!==5) {
  throw Error("Incomplete Spanish schema coverage");
}

console.log("PASS: 5 Spanish WebPage and BreadcrumbList graphs with es-US language");
console.log("PASS: Spanish headings, reciprocal hreflang, canonical IDs and no schema leakage across "+urls.length+" sitemap pages");
