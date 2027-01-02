import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, createReadStream } from 'node:fs';
import { resolve, sep, extname } from 'node:path';
import { chromium } from 'playwright-core';
import { sitemapUrls, publicPaths, normalizeLink } from './policy.mjs';

const paths = new Set(publicPaths(sitemapUrls(readFileSync('public/sitemap.xml','utf8'))));
const samples = [
  '/', '/guides/', '/legal-media/', '/pricing/', '/for-law-firms/',
  '/community-legal-resources/', '/signup/', '/guides/what-to-do-after-car-accident-el-paso/',
  '/guides/what-to-do-after-uber-lyft-accident-el-paso/',
  '/el-paso-rideshare-accident-lawyers/',
  '/el-paso-uber-lyft-accident-lawyers/',
  '/el-paso-business-lawyers/', '/el-paso-green-card-lawyers/',
  '/el-paso-rollover-accident-lawyers/', '/el-paso-probate-lawyers/',
  '/el-paso-visa-lawyers/', '/el-paso-citizenship-lawyers/',
  '/el-paso-workers-compensation-lawyers/', '/el-paso-slip-and-fall-lawyers/',
  '/el-paso-wrongful-termination-lawyers/', '/el-paso-protective-order-lawyers/',
  '/el-paso-personal-injury-lawyers/', '/el-paso-bicycle-accident-lawyers/',
  '/el-paso-premises-liability-lawyers/',
  '/guides/what-to-do-after-slip-and-fall-el-paso/',
  '/es/abogados-de-derecho-laboral-el-paso/',
  '/es/abogados-de-derecho-familiar-el-paso/',
  '/es/abogados-de-defensa-penal-el-paso/',
  '/es/abogados-de-inmigracion-el-paso/',
  '/es/abogados-de-accidentes-de-auto-el-paso/',
  '/el-paso-workplace-discrimination-lawyers/',
  '/el-paso-age-discrimination-lawyers/',
  '/el-paso-overtime-pay-disputes-lawyers/',
  '/el-paso-sex-discrimination-lawyers/',
  '/el-paso-employment-lawyers/',
  '/el-paso-retaliation-lawyers/',
  '/el-paso-wage-hour-lawyers/',
  '/el-paso-guardianship-lawyers/',
  '/el-paso-construction-accident-lawyers/',
  '/el-paso-drunk-driving-accident-lawyers/',
  '/el-paso-car-accident-lawyers/',
  '/el-paso-truck-accident-lawyers/',
  '/el-paso-semi-truck-accident-lawyer/',
  '/el-paso-18-wheeler-accident-lawyer/',
  '/guides/truck-accident-evidence-texas/',
  '/el-paso-motorcycle-accident-lawyers/',
  '/guides/what-to-do-after-motorcycle-accident-el-paso/',
  '/el-paso-t-bone-accident-lawyers/',
  '/el-paso-intersection-accident-lawyers/',
  '/guides/how-to-get-texas-crash-report-el-paso/',
  '/el-paso-uninsured-motorist-lawyers/',
  '/guides/uninsured-driver-accident-texas/',
  '/el-paso-drug-crimes-lawyers/',
  '/el-paso-criminal-defense-lawyers/',
  '/el-paso-probation-violation-lawyers/',
  '/guides/what-to-do-after-arrest-el-paso/',
  '/guides/how-to-choose-a-criminal-defense-lawyer-el-paso/',
  '/el-paso-federal-criminal-defense-lawyers/',
  '/el-paso-appeals-lawyers/',
  '/guides/el-paso-bicycle-pedestrian-safety/',
  '/guides/how-to-choose-a-lawyer-el-paso/',
  '/guides/catastrophic-injury-future-care-lost-income-el-paso/',
  '/guides/el-paso-traffic-crash-statistics/',
  '/el-paso-pedestrian-accident-lawyers/',
  '/firm/bill-d-hicks',
  '/firm/carter-law-firm',
];

const expectedContextualGuideLinks = {
  "/guides/how-to-choose-a-lawyer-el-paso/": [
    "/el-paso-personal-injury-lawyers/",
    "/el-paso-criminal-defense-lawyers/"
  ],
  "/guides/el-paso-traffic-crash-statistics/": [
    "/el-paso-personal-injury-lawyers/",
    "/el-paso-motorcycle-accident-lawyers/",
    "/el-paso-truck-accident-lawyers/",
    "/el-paso-t-bone-accident-lawyers/"
  ],
  "/guides/what-to-do-after-car-accident-el-paso/": [
    "/el-paso-personal-injury-lawyers/",
    "/el-paso-wrong-way-accident-lawyers/",
    "/el-paso-sideswipe-accident-lawyers/",
    "/el-paso-lane-change-accident-lawyers/",
    "/el-paso-merging-accident-lawyers/",
    "/el-paso-failure-to-yield-accident-lawyers/",
    "/el-paso-red-light-accident-lawyers/"
  ],
  "/guides/how-to-get-texas-crash-report-el-paso/": [
    "/el-paso-personal-injury-lawyers/"
  ],
  "/guides/truck-accident-evidence-texas/": [
    "/el-paso-semi-truck-accident-lawyer/",
    "/el-paso-18-wheeler-accident-lawyer/"
  ],
  "/guides/catastrophic-injury-future-care-lost-income-el-paso/": [
    "/el-paso-personal-injury-lawyers/",
    "/el-paso-truck-accident-lawyers/",
    "/el-paso-motorcycle-accident-lawyers/"
  ]
};

for (const url of sitemapUrls(readFileSync('dist/sitemap.xml','utf8'))) {
  const route = new URL(url).pathname;
  const html = readFileSync(
    resolve('dist', route.replace(/^\/+/, ''), 'index.html'),
    'utf8'
  );

  const sections = [...html.matchAll(
    /<section\b[^>]*\bid="guide-contextual-practice-links"[^>]*>[\s\S]*?<\/section>/gi
  )];

  const expected = expectedContextualGuideLinks[route];

  if (!expected) {
    if (sections.length) throw Error('Unexpected contextual links: ' + route);
    continue;
  }

  if (sections.length !== 1) {
    throw Error('Missing static contextual guide section: ' + route);
  }

  const links = [...sections[0][0].matchAll(
    /<a\b[^>]*\bhref="([^"]+)"[^>]*>/gi
  )].map(m => m[1]);

  if (links.length !== expected.length ||
      !expected.every(href => links.includes(href))) {
    throw Error('Static contextual guide link mismatch: ' + route);
  }
}

console.log('PASS: 19 static contextual links across six guides; no leakage');

async function checkGuideSchema(page,path) {
  const expected="https://www.elpasosbestlawyers.com"+path;
  await page.waitForFunction(url=>{
    try {
      const el=document.querySelector("script#guide-article-schema");
      return JSON.parse(el?.textContent || "{}")["@graph"]?.some(n=>n["@type"]==="Article" && n.url===url);
    } catch { return false; }
  },expected,{timeout:20000});
  const script=page.locator("script#guide-article-schema");
  const graph=JSON.parse(await script.textContent())["@graph"];
  const article=graph.find(n=>n["@type"]==="Article");
  const crumbs=graph.find(n=>n["@type"]==="BreadcrumbList");
  if(await script.count()!==1 || graph.length!==3 ||
     article.headline!==await page.locator("h1").textContent() ||
     await page.locator('link[rel="canonical"]').getAttribute("href")!==expected ||
     crumbs?.itemListElement?.[2]?.item!==expected){
    throw Error("Rendered guide schema mismatch: "+path);
  }
}
async function checkPracticeSchema(page,path) {
  const url="https://www.elpasosbestlawyers.com"+path;

  await page.waitForFunction(expected=>{
    try {
      const script=document.querySelector("script#practice-area-schema");
      return JSON.parse(script?.textContent||"{}")["@graph"]?.some(
        n=>n["@type"]==="WebPage" && n.url===expected
      );
    } catch {return false;}
  },url,{timeout:20000});

  await page.waitForFunction(
    expected=>document.querySelector('link[rel="canonical"]')?.getAttribute("href")===expected,
    url
  );

  const script=page.locator("script#practice-area-schema");
  const graph=JSON.parse(await script.textContent())["@graph"];
  const p=graph.find(n=>n["@type"]==="WebPage");
  const b=graph.find(n=>n["@type"]==="BreadcrumbList");
  const name=(await page.locator("h1").textContent()).trim().replace(/\s+/g," ");

  if(
    await script.count()!==1 ||
    graph.length!==2 ||
    p?.["@id"]!==url+"#webpage" ||
    p.name!==name ||
    p.breadcrumb?.["@id"]!==b?.["@id"] ||
    b?.itemListElement?.[1]?.item!==url ||
    await page.locator('link[rel="canonical"]').count()!==1
  ) {
    throw Error("Rendered practice-area graph mismatch: "+path);
  }
}

async function checkSpanishSchema(page,path) {
  const url="https://www.elpasosbestlawyers.com"+path;
  const script=page.locator("script#spanish-legal-schema");

  await script.waitFor({state:"attached"});

  const graph=JSON.parse(await script.textContent())["@graph"];
  const p=graph.find(n=>n["@type"]==="WebPage");
  const b=graph.find(n=>n["@type"]==="BreadcrumbList");

  const name=(await page.locator("h1").textContent())
    .trim().replace(/\s+/g," ");

  if(
    await script.count()!==1 ||
    graph.length!==2 ||
    p?.["@id"]!==url+"#webpage" ||
    p.url!==url ||
    p.inLanguage!=="es-US" ||
    p.name!==name ||
    p.breadcrumb?.["@id"]!==b?.["@id"] ||
    b?.itemListElement?.[0]?.name!=="Inicio" ||
    b?.itemListElement?.[1]?.item!==url ||
    await page.locator("script#practice-area-schema").count()!==0 ||
    await page.locator('link[rel="canonical"]').getAttribute("href")!==url
  ) {
    throw Error("Rendered Spanish graph mismatch: "+path);
  }
}

const root = resolve('dist');
const types = {'.html':'text/html', '.js':'application/javascript', '.css':'text/css',
  '.json':'application/json', '.svg':'image/svg+xml', '.png':'image/png',
  '.jpg':'image/jpeg', '.webp':'image/webp', '.woff2':'font/woff2'};
const server = createServer((req,res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    let file = resolve(root,'.'+pathname);
    if (file !== root && !file.startsWith(root+sep)) {res.writeHead(403).end();return;}
    if (existsSync(file) && statSync(file).isDirectory()) file = resolve(file,'index.html');
    if (!existsSync(file) || !statSync(file).isFile()) {res.writeHead(404).end();return;}
    res.writeHead(200,{'Content-Type':types[extname(file)] || 'application/octet-stream'});
    createReadStream(file).pipe(res);
  } catch {res.writeHead(500).end();}
});
const chrome = process.env.EPBL_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
if (!existsSync(chrome)) throw Error('Chrome not found; set EPBL_CHROME_PATH to the installed Chrome executable.');
let browser;
try {
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  browser = await chromium.launch({executablePath:chrome,headless:true});
  const base = 'http://127.0.0.1:'+server.address().port;
  for (const path of samples) {
    const page = await browser.newPage();
    // Local route regression only: never send test impressions or auth requests to production.
    await page.route('**/*', route => route.request().url().startsWith(base + '/') ? route.continue() : route.abort());
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => {if(m.type()==='error') errors.push(m.text());});
    const response = await page.goto(base+path,{waitUntil:'domcontentloaded',timeout:30000});
    if (response?.status() !== 200) throw Error('Browser route status: '+path);
    await page.waitForFunction(() => {
      const root = document.getElementById('root');
      return root && Object.keys(root).some(k=>k.startsWith('__reactContainer$')) &&
        root.querySelector('h1') && root.querySelector('a[href]');
    },{},{timeout:20000});
    await page.waitForTimeout(400);
    if (path.startsWith('/es/') || ['/el-paso-drug-crimes-lawyers/', '/el-paso-drunk-driving-accident-lawyers/', '/el-paso-workers-compensation-lawyers/', '/el-paso-construction-accident-lawyers/', '/el-paso-bicycle-accident-lawyers/', '/el-paso-workplace-discrimination-lawyers/', '/es/abogados-de-defensa-penal-el-paso/', '/es/abogados-de-derecho-familiar-el-paso/', '/es/abogados-de-derecho-laboral-el-paso/'].includes(path)) {
      const expected = 'https://www.elpasosbestlawyers.com' + path;
      const canonical = page.locator('link[rel="canonical"]');
      if (await canonical.count() !== 1 ||
          await canonical.getAttribute('href') !== expected) {
        throw Error(path + ': incorrect browser canonical');
      }
      if (await page.locator('meta[property="og:url"]').getAttribute('content') !== expected) {
        throw Error(path + ': incorrect browser og:url');
      }
    }
    const links = await page.locator('a[href]').evaluateAll(anchors=>anchors.map(a=>a.getAttribute('href')));

    if (path === "/legal-media/") {
      const emblem = page.locator('header img[src="/logo-header-168.webp"]');

      if (await emblem.count() !== 1) {
        throw Error("Optimized Legal Media emblem missing");
      }

      await emblem.evaluate(img => img.decode());

      console.log("PASS: optimized Legal Media header emblem");
    }

    const expectedGuideLinks = expectedContextualGuideLinks[path];
    const guideResources = page.locator('#guide-contextual-practice-links');

    if (expectedGuideLinks) {
      if (await guideResources.count() !== 1) {
        throw Error('Missing rendered contextual guide resources: ' + path);
      }

      const actualGuideLinks = await guideResources.locator('a[href]').evaluateAll(
        anchors => anchors.map(a => a.getAttribute('href'))
      );

      if (actualGuideLinks.length !== expectedGuideLinks.length ||
          !expectedGuideLinks.every(href => actualGuideLinks.includes(href))) {
        throw Error('Rendered contextual guide link mismatch: ' + path);
      }

      console.log('PASS: contextual guide links ' + path);
    } else if (await guideResources.count()) {
      throw Error('Contextual guide links leaked onto ' + path);
    }

    const tBoneRoute = '/el-paso-t-bone-accident-lawyers/';

    if (path === tBoneRoute) {
      const required = [
        '/el-paso-car-accident-lawyers/',
        '/el-paso-intersection-accident-lawyers/',
        '/guides/el-paso-traffic-crash-statistics/',
        '/guides/uninsured-driver-accident-texas/',
        '/guides/how-to-get-texas-crash-report-el-paso/',
        'https://www.txdot.gov/data-maps/crash-reports-records.html',
        'https://www.tdi.texas.gov/tips/what-to-do-after-a-wreck.html',
      ];

      for (const href of required) {
        if (!links.includes(href)) {
          throw Error('Missing T-bone resource: ' + href);
        }
      }

      if (
        await page.locator('#official-legal-resources').count() !== 1 ||
        await page.locator('h1').textContent() !==
          'Best T-Bone Accident Lawyers in El Paso, Texas' ||
        !(await page.locator('main').textContent())
          .includes('What should I document after a T-bone accident in El Paso?')
      ) {
        throw Error('T-bone content regression');
      }

      console.log('PASS: T-bone education and official resources');
    }

    if ([
      '/el-paso-car-accident-lawyers/',
      '/el-paso-intersection-accident-lawyers/',
      '/guides/what-to-do-after-car-accident-el-paso/',
      '/guides/how-to-get-texas-crash-report-el-paso/'
    ].includes(path) && !links.includes(tBoneRoute)) {
      throw Error('Missing T-bone internal link: ' + path);
    }

    const probationRoute = '/el-paso-probation-violation-lawyers/';

    if (path === probationRoute) {
      for (const href of [
        '/el-paso-criminal-defense-lawyers/',
        '/guides/what-to-do-after-arrest-el-paso/',
        '/guides/how-to-choose-a-criminal-defense-lawyer-el-paso/',
        'https://statutes.capitol.texas.gov/?artSec=42A.108&chapter=CR.42A&code=CR&tab=1',
        'https://www.epcounty.com/214/El-Paso-County-Community-Supervision-Cor',
        'https://www.epcounty.com/1271/Criminal-Cases',
        'https://www.epcounty.com/877/I-Need-a-Lawyer',
      ]) {
        if (!links.includes(href)) throw Error('Missing probation resource: ' + href);
      }

      if (!(await page.locator('main').textContent()).includes('What should I bring to a probation violation attorney consultation?')) {
        throw Error('Probation education missing');
      }

      console.log('PASS: Probation education and official resources');
    }

    if ([
      '/el-paso-criminal-defense-lawyers/',
      '/guides/what-to-do-after-arrest-el-paso/',
      '/guides/how-to-choose-a-criminal-defense-lawyer-el-paso/'
    ].includes(path) && !links.includes(probationRoute)) {
      throw Error('Missing probation backlink: ' + path);
    }

    const motorcycleRoute = '/el-paso-motorcycle-accident-lawyers/';

    if (path === motorcycleRoute) {
      for (const href of [
        '/guides/what-to-do-after-motorcycle-accident-el-paso/',
        '/guides/el-paso-traffic-crash-statistics/',
        '/el-paso-personal-injury-lawyers/',
        '/el-paso-uninsured-motorist-lawyers/',
        'https://www.txdot.gov/safety/traffic-safety-campaigns/motorcycle-safety.html',
        'https://www.txdot.gov/data-maps/crash-reports-records.html',
        'https://statutes.capitol.texas.gov/GetStatute.aspx?Code=CP&Value=33.001',
      ]) {
        if (!links.includes(href)) {
          throw Error('Missing motorcycle resource: ' + href);
        }
      }

      if (
        await page.locator('#official-legal-resources').count() !== 1 ||
        await page.locator('h1').textContent() !==
          'Motorcycle Accident Lawyers in El Paso, TX' ||
        !(await page.locator('main').textContent()).includes(
          'What if a motorcycle crash happens near the Texas and New Mexico state line?'
        )
      ) {
        throw Error('Motorcycle education regression');
      }

      console.log('PASS: Motorcycle local SEO and official resources');
    }

    if ([
      '/el-paso-personal-injury-lawyers/',
      '/el-paso-car-accident-lawyers/',
      '/guides/what-to-do-after-motorcycle-accident-el-paso/'
    ].includes(path) && !links.includes(motorcycleRoute)) {
      throw Error('Missing motorcycle backlink: ' + path);
    }

    const truckLinks = {
      '/el-paso-truck-accident-lawyers/': ['/el-paso-semi-truck-accident-lawyer/', '/el-paso-18-wheeler-accident-lawyer/', '/guides/truck-accident-evidence-texas/'],
      '/el-paso-semi-truck-accident-lawyer/': ['/el-paso-truck-accident-lawyers/', '/el-paso-18-wheeler-accident-lawyer/', '/guides/truck-accident-evidence-texas/', 'https://safer.fmcsa.dot.gov/companysnapshot.aspx', 'https://www.fmcsa.dot.gov/regulations/hours-of-service', 'https://www.fmcsa.dot.gov/regulations/cargo-securement/cargo-securement-rules', 'https://www.ecfr.gov/current/title-49/subtitle-B/chapter-III/subchapter-B/part-396'],
      '/el-paso-18-wheeler-accident-lawyer/': ['/el-paso-truck-accident-lawyers/', '/el-paso-semi-truck-accident-lawyer/', '/guides/truck-accident-evidence-texas/', 'https://www.fmcsa.dot.gov/hours-service/elds/how-long-must-motor-carrier-retain-electronic-logging-device-eld-record-duty-0', 'https://www.txdot.gov/data-maps/crash-reports-records.html'],
      '/guides/truck-accident-evidence-texas/': ['/el-paso-truck-accident-lawyers/'],
    };

    if (truckLinks[path]) {
      for (const href of truckLinks[path]) {
        if (!links.includes(href)) {
          throw Error('Missing truck resource: ' + path + ' ' + href);
        }
      }

      if (path === '/el-paso-truck-accident-lawyers/' &&
          await page.locator('#truck-crash-topics').count() !== 1) {
        throw Error('Truck topic differentiation missing');
      }

      if (['/el-paso-semi-truck-accident-lawyer/', '/el-paso-18-wheeler-accident-lawyer/'].includes(path) &&
          await page.locator('#official-legal-resources').count() !== 1) {
        throw Error('Missing trucking official resources');
      }

      console.log('PASS: Truck search-intent differentiation ' + path);
    }


    if (path === '/el-paso-personal-injury-lawyers/') {
      const section = page.locator('#personal-injury-local-resources');

      if (await section.count() !== 1) {
        throw Error('Missing personal injury local resources');
      }

      const localLinks = await section.locator('a[href]').evaluateAll(
        anchors => anchors.map(a => a.getAttribute('href'))
      );

      for (const href of [
        'https://epcounty.com/576/Records-Search',
        'https://www.txdot.gov/data-maps/crash-reports-records.html',
        'https://www.tdi.texas.gov/consumer/get-help-with-an-insurance-complaint.html',
        '/guides/how-to-get-texas-crash-report-el-paso/',
        '/guides/how-to-choose-a-lawyer-el-paso/',
        '/guides/el-paso-traffic-crash-statistics/',
      ]) {
        if (!localLinks.includes(href)) {
          throw Error('Missing personal injury local resource: ' + href);
        }
      }

      const content = await section.textContent();

      if (!content.includes('El Paso County') ||
          !content.includes('Horizon City') ||
          !content.includes('New Mexico')) {
        throw Error('Missing personal injury regional context');
      }

      console.log('PASS: Personal injury local SEO and official resources');
    }

    const spanishCarRoute = '/es/abogados-de-accidentes-de-auto-el-paso/';

    if (path === spanishCarRoute) {
      for (const href of [
        '/el-paso-car-accident-lawyers/',
        '/guides/el-paso-traffic-crash-statistics/',
        '/guides/texas-car-accident-statute-of-limitations/',
        'https://www.tdi.texas.gov/consumer/auto-insurance-faq-sp.html',
        'https://www.tdi.texas.gov/consumer/get-help-with-an-insurance-complaint-sp.html',
      ]) {
        if (!links.includes(href)) {
          throw Error('Missing Spanish accident resource: ' + href);
        }
      }

      if (!(await page.locator('main').textContent()).includes(
        'Accidentes de carro en El Paso'
      )) {
        throw Error('Missing local Spanish accident education');
      }

      console.log('PASS: Spanish car accident local relevance and official resources');
    }

    if ([
      '/el-paso-car-accident-lawyers/',
      '/el-paso-personal-injury-lawyers/',
      '/guides/what-to-do-after-car-accident-el-paso/',
      '/guides/how-to-get-texas-crash-report-el-paso/',
      '/guides/uninsured-driver-accident-texas/'
    ].includes(path) && !links.includes(spanishCarRoute)) {
      throw Error('Missing Spanish car accident backlink: ' + path);
    }

    const spanishSections = {
      '/es/abogados-de-inmigracion-el-paso/': 'inmigracion-educacion-es',
      '/es/abogados-de-derecho-laboral-el-paso/': 'derecho-laboral-educacion-es',
      '/es/abogados-de-derecho-familiar-el-paso/': 'derecho-familiar-educacion-es',
      '/es/abogados-de-defensa-penal-el-paso/': 'defensa-penal-educacion-es',
      '/es/abogados-de-accidentes-de-auto-el-paso/': 'pasos-accidente-es'
    };

    if (path.startsWith('/es/')) {
      if (
        await page.locator('html').getAttribute('lang') !== 'es' ||
        await page.locator('main[lang="es"]').count() !== 1 ||
        await page.locator('#' + spanishSections[path]).count() !== 1 ||
        await page.locator('#consulta-es').count() !== 1
      ) {
        throw Error('Deferred Spanish route failed: ' + path);
      }

      console.log('PASS: Deferred Spanish route ' + path);
    }

    if (!path.startsWith('/firm/') && await page.locator("script#firm-profile-schema").count()) {
      throw Error("Firm schema leaked onto " + path);
    }
    if (path.startsWith('/firm/')) {
      const url = "https://www.elpasosbestlawyers.com" + path;
      const schema = page.locator("script#firm-profile-schema");
      await schema.waitFor({state:"attached"});
      const graph = JSON.parse(await schema.textContent())["@graph"];
      const firm = graph.find(n=>n["@type"]==="LegalService");
      const webpage = graph.find(n=>n["@type"]==="WebPage");

      if (await schema.count()!==1 || graph.length!==2 ||
          firm?.["@id"]!==url+"#firm" ||
          firm.name!==(await page.locator("h1").textContent()).trim() ||
          webpage?.["@id"]!==url+"#webpage" ||
          webpage.url!==url ||
          webpage.mainEntity?.["@id"]!==firm["@id"] ||
          firm.mainEntityOfPage?.["@id"]!==webpage["@id"]) {
        throw Error("Rendered firm schema mismatch: " + path);
      }

      console.log("PASS: rendered firm schema " + path);
      const records = JSON.parse(readFileSync('src/data/firmSeoMetadata.json', 'utf8'));
      const expected = records[path.split('/').pop()];
      if (await page.title() !== expected.title ||
          await page.locator('meta[name="description"]').getAttribute('content') !== expected.description ||
          await page.locator('link[rel="canonical"]').count() !== 1 ||
          await page.locator('link[rel="canonical"]').getAttribute('href') !== 'https://www.elpasosbestlawyers.com' + path ||
          await page.locator('meta[name="robots"]').getAttribute('content') !== 'index, follow') {
        throw Error('Rendered firm metadata mismatch: ' + path);
      }
    }
    if ([
      '/el-paso-personal-injury-lawyers/',
      '/el-paso-slip-and-fall-lawyers/',
      '/guides/what-to-do-after-slip-and-fall-el-paso/'
    ].includes(path)) {
      if (!links.includes('/el-paso-premises-liability-lawyers/')) {
        throw Error('Missing premises liability incoming link: ' + path);
      }
    }

    if (path === '/el-paso-premises-liability-lawyers/') {
      const required = [
        '/el-paso-personal-injury-lawyers/',
        '/el-paso-slip-and-fall-lawyers/',
        '/guides/what-to-do-after-slip-and-fall-el-paso/',
        '/guides/how-to-choose-a-lawyer-el-paso/',
        'https://www.elpasotexas.gov/311',
        'https://www.elpasotexas.gov/code-enforcement',
        'https://www.txcourts.gov/media/1458326/230041pc.pdf',
      ];

      for (const href of required) {
        if (!links.includes(href)) {
          throw Error('Missing premises liability resource: ' + href);
        }
      }

      if (
        await page.locator('#official-legal-resources').count() !== 1 ||
        await page.locator('h1').textContent() !==
          'Premises Liability Lawyers in El Paso, TX' ||
        await page.locator('link[rel="canonical"]').count() !== 1 ||
        await page.locator('link[rel="canonical"]').getAttribute('href') !==
          'https://www.elpasosbestlawyers.com' + path
      ) {
        throw Error('Premises liability SEO regression');
      }

      console.log('PASS: Premises liability content and resource links');
    }

    const rideshareRequiredLinks = {
      '/el-paso-rideshare-accident-lawyers/': [
        '/el-paso-uber-lyft-accident-lawyers/',
        '/guides/what-to-do-after-uber-lyft-accident-el-paso/',
        'https://tdi.texas.gov/Tips/ride-sharing.html',
      ],
      '/el-paso-uber-lyft-accident-lawyers/': [
        '/el-paso-rideshare-accident-lawyers/',
        '/guides/what-to-do-after-uber-lyft-accident-el-paso/',
      ],
      '/guides/what-to-do-after-uber-lyft-accident-el-paso/': [
        '/el-paso-uber-lyft-accident-lawyers/',
        'https://help.uber.com/riders/article/i-was-involved-in-an-accident?nodeId=0363b5df-3ed9-4e8f-81b0-bf333f16b98a',
        'https://help.lyft.com/hc/en-us/all/articles/360018628473-Report-an-accident-or-collision',
      ],
    };

    if (rideshareRequiredLinks[path]) {
      for (const href of rideshareRequiredLinks[path]) {
        if (!links.includes(href)) {
          throw Error('Missing rideshare resource: ' + path + ' ' + href);
        }
      }

      if (
        await page.locator('link[rel="canonical"]').count() !== 1 ||
        await page.locator('link[rel="canonical"]').getAttribute('href') !==
          'https://www.elpasosbestlawyers.com' + path
      ) {
        throw Error('Rideshare canonical regression: ' + path);
      }

      console.log('PASS: Distinct rideshare SEO route ' + path);
    }

    const employmentRequiredLinks = {
      '/el-paso-retaliation-lawyers/': [
        '/el-paso-employment-lawyers/',
        '/el-paso-wrongful-termination-lawyers/',
        '/el-paso-workers-compensation-lawyers/',
        '/es/abogados-de-derecho-laboral-el-paso/',
        'https://statutes.capitol.texas.gov/GetStatute.aspx?Code=LA&Value=451.001',
        'https://www.eeoc.gov/laws/guidance/questions-and-answers-enforcement-guidance-retaliation-and-related-issues',
        'https://efte.twc.texas.gov/wrongful_discharge.html',
      ],
      '/el-paso-wrongful-termination-lawyers/': [
        '/el-paso-employment-lawyers/',
        '/el-paso-retaliation-lawyers/',
        '/el-paso-workers-compensation-lawyers/',
        'https://efte.twc.texas.gov/wrongful_discharge.html',
      ],
      '/el-paso-workers-compensation-lawyers/': [
        '/el-paso-retaliation-lawyers/',
      ],
      '/el-paso-sex-discrimination-lawyers/': [
        '/el-paso-employment-lawyers/',
        '/el-paso-workplace-discrimination-lawyers/',
        '/el-paso-wage-hour-lawyers/',
        '/el-paso-retaliation-lawyers/',
        '/es/abogados-de-derecho-laboral-el-paso/',
        'https://www.eeoc.gov/equal-paycompensation-discrimination',
        'https://www.eeoc.gov/sex-based-discrimination',
        'https://www.twc.texas.gov/programs/civil-rights/employment-discrimination',
      ],
      '/el-paso-age-discrimination-lawyers/': [
        '/el-paso-employment-lawyers/',
        '/el-paso-workplace-discrimination-lawyers/',
        '/es/abogados-de-derecho-laboral-el-paso/',
        'https://www.eeoc.gov/age-discrimination',
        'https://www.eeoc.gov/how-file-charge-employment-discrimination',
      ],
      '/el-paso-overtime-pay-disputes-lawyers/': [
        '/el-paso-employment-lawyers/',
        '/el-paso-wage-hour-lawyers/',
        '/guides/unpaid-wages-el-paso-texas/',
        'https://www.dol.gov/agencies/whd/contact/complaints/information',
        'https://www.twc.texas.gov/programs/wage-and-hour/texas-payday-law',
      ],
      '/el-paso-employment-lawyers/': [
        '/el-paso-sex-discrimination-lawyers/',
        '/el-paso-age-discrimination-lawyers/',
        '/el-paso-overtime-pay-disputes-lawyers/',
      ],
      '/el-paso-wage-hour-lawyers/': [
        '/el-paso-sex-discrimination-lawyers/',
        '/el-paso-overtime-pay-disputes-lawyers/',
        '/guides/unpaid-wages-el-paso-texas/',
      ],
      '/el-paso-workplace-discrimination-lawyers/': [
        '/el-paso-sex-discrimination-lawyers/',
        '/el-paso-age-discrimination-lawyers/',
      ],
    };

    if (employmentRequiredLinks[path]) {
      for (const href of employmentRequiredLinks[path]) {
        if (!links.includes(href)) {
          throw Error("Missing employment resource: " + path + " " + href);
        }
      }

      console.log("PASS: Employment resource links " + path);
    }

    if (path === '/el-paso-age-discrimination-lawyers/' &&
        await page.locator('#age-discrimination-rights').count() !== 1) {
      throw Error("Age discrimination education section missing");
    }

    if (path === '/el-paso-overtime-pay-disputes-lawyers/' &&
        (await page.locator('#overtime-claim-options').count() !== 1 ||
         await page.locator('#overtime-inquiry').count() !== 1)) {
      throw Error("Overtime resources or inquiry section missing");
    }


    if (path === '/el-paso-sex-discrimination-lawyers/' &&
        await page.locator('#equal-pay-discrimination').count() !== 1) {
      throw Error("Equal pay education section missing");
    }


    if (path === '/el-paso-wrongful-termination-lawyers/' &&
        await page.locator('#wrongful-termination-rights').count() !== 1) {
      throw Error("Wrongful termination education missing");
    }

    if (path === '/el-paso-retaliation-lawyers/' &&
        !(await page.locator('main').textContent()).includes('Texas Labor Code Section 451.001')) {
      throw Error("Workers compensation retaliation education missing");
    }

    const federalResourceLinks = {
      '/el-paso-federal-criminal-defense-lawyers/': [
        '/el-paso-criminal-defense-lawyers/',
        '/el-paso-appeals-lawyers/',
        '/es/abogados-de-defensa-penal-el-paso/',
        'https://www.txwd.uscourts.gov/court-information/jurisdiction-and-venue/',
        'https://www.uscourts.gov/about-federal-courts/types-cases/criminal-cases',
        'https://www.uscourts.gov/about-federal-courts/defender-services',
        'https://www.uscourts.gov/court-records/find-a-case-pacer',
      ],
      '/el-paso-appeals-lawyers/': [
        '/el-paso-federal-criminal-defense-lawyers/',
        'https://www.ca5.uscourts.gov/about-the-court',
        'https://www.ca5.uscourts.gov/rules-procedures',
        'https://www.uscourts.gov/forms-rules/current-rules-practice-procedure',
        'https://www.txcourts.gov/8thcoa',
      ],
      '/el-paso-criminal-defense-lawyers/': [
        '/el-paso-federal-criminal-defense-lawyers/',
        '/el-paso-appeals-lawyers/',
      ],
    };

    if (federalResourceLinks[path]) {
      for (const href of federalResourceLinks[path]) {
        if (!links.includes(href)) {
          throw Error("Missing federal court resource: " + path + " " + href);
        }
      }

      console.log("PASS: Federal court and appellate resources " + path);
    }

    if (path === '/el-paso-criminal-defense-lawyers/') {
      if (!links.includes('/el-paso-drug-crimes-lawyers/') ||
          !links.includes('https://www.epcounty.com/877/I-Need-a-Lawyer')) {
        throw Error('Missing criminal defense resource links');
      }
    }
    if (path === '/el-paso-drug-crimes-lawyers/') {
      const required = [
        '/el-paso-criminal-defense-lawyers/',
        '/el-paso-federal-criminal-defense-lawyers/',
        '/el-paso-dwi-lawyers/',
        '/guides/what-to-do-after-arrest-el-paso/',
        '/guides/how-to-choose-a-criminal-defense-lawyer-el-paso/',
        'https://www.epcounty.com/1271/Criminal-Cases',
        'https://www.epcounty.com/877/I-Need-a-Lawyer',
      ];
      for (const href of required) {
        if (!links.includes(href)) {
          throw Error('Missing drug crimes resource: ' + href);
        }
      }
    }
    const uninsuredRequiredLinks = {
      '/el-paso-uninsured-motorist-lawyers/': [
        '/el-paso-car-accident-lawyers/',
        '/guides/uninsured-driver-accident-texas/',
        '/es/abogados-de-accidentes-de-auto-el-paso/',
        'https://www.tdi.texas.gov/tips/uninsured-motorist-coverage.html',
        'https://www.tdi.texas.gov/pubs/consumer/cb020.html',
        'https://www.tdi.texas.gov/blog/hit-and-run.html',
        'https://www.tdi.texas.gov/consumer/get-help-with-an-insurance-complaint.html',
      ],
      '/el-paso-car-accident-lawyers/': [
        '/el-paso-uninsured-motorist-lawyers/',
      ],
      '/guides/uninsured-driver-accident-texas/': [
        '/el-paso-uninsured-motorist-lawyers/',
        '/el-paso-car-accident-lawyers/',
      ],
    };

    if (uninsuredRequiredLinks[path]) {
      for (const href of uninsuredRequiredLinks[path]) {
        if (!links.includes(href)) {
          throw Error("Missing uninsured motorist resource: " + path + " " + href);
        }
      }

      console.log("PASS: Uninsured motorist resources " + path);
    }

    if (path === '/el-paso-uninsured-motorist-lawyers/' &&
        (!(await page.locator('main').textContent()).includes('Texas Insurance Code Section 1952.101') ||
         await page.locator('#official-legal-resources').count() !== 1)) {
      throw Error("Uninsured motorist educational resources missing");
    }

    if (path === '/el-paso-car-accident-lawyers/') {
      if (!links.includes('/el-paso-drunk-driving-accident-lawyers/')) {
        throw Error('Missing drunk driving accident backlink');
      }
    }
    if (path === '/el-paso-drunk-driving-accident-lawyers/') {
      const required = [
        '/el-paso-car-accident-lawyers/',
        '/guides/el-paso-traffic-crash-statistics/',
        '/el-paso-catastrophic-injury-lawyers/',
        'https://www.txdot.gov/data-maps/crash-reports-records.html',
        'https://www.texasattorneygeneral.gov/crime-victims/crime-victims-compensation-program/crime-victims-compensation-eligibility-find-out-if-you-qualify',
      ];
      for (const href of required) {
        if (!links.includes(href)) {
          throw Error('Missing drunk driving accident resource: ' + href);
        }
      }
    }
    if (path === '/el-paso-workers-compensation-lawyers/') {
      const required = [
        '/el-paso-construction-accident-lawyers/',
        '/el-paso-catastrophic-injury-lawyers/',
        'https://tdi.texas.gov/wc/employee/iefaqe.html',
        'https://tdi.texas.gov/forms/dwc/dwc041firstrpt.pdf',
        'https://tdi.texas.gov/WC/employee/dispute.html',
        'https://oiec.texas.gov/employee/ombudsman.html',
      ];
      for (const href of required) {
        if (!links.includes(href)) {
          throw Error('Missing workers compensation resource: ' + href);
        }
      }
    }
    if (path === '/el-paso-construction-accident-lawyers/') {
      const required = [
        '/el-paso-workers-compensation-lawyers/',
        '/el-paso-premises-liability-lawyers/',
        '/el-paso-catastrophic-injury-lawyers/',
        'https://tdi.texas.gov/wc/employee/iefaqe.html',
        'https://www.osha.gov/workers/file-complaint',
      ];
      for (const href of required) {
        if (!links.includes(href)) {
          throw Error('Missing construction resource: ' + href);
        }
      }
    }
    if (path === '/el-paso-guardianship-lawyers/') {
      if (!links.includes('/el-paso-family-lawyers/') ||
          links.some(value => value?.includes('/el-paso-family-law-lawyers'))) {
        throw Error('Guardianship Family Law link regression');
      }
    }
    if (["/guides/","/guides/el-paso-traffic-crash-statistics/","/el-paso-bicycle-accident-lawyers/","/el-paso-pedestrian-accident-lawyers/","/community-legal-resources/"].includes(path) && !links.includes("/guides/el-paso-bicycle-pedestrian-safety/")) {
      throw Error(path + ": missing community safety guide link");
    }
    if (path === "/guides/el-paso-bicycle-pedestrian-safety/") {
      if (await page.locator("h1").textContent() !== "El Paso Bicycle and Pedestrian Safety Guide" ||
          await page.locator('link[rel="canonical"]').count() !== 1 ||
          await page.locator('link[rel="canonical"]').getAttribute("href") !== "https://www.elpasosbestlawyers.com/guides/el-paso-bicycle-pedestrian-safety/" ||
          await page.locator('meta[property="og:url"]').getAttribute("content") !== "https://www.elpasosbestlawyers.com/guides/el-paso-bicycle-pedestrian-safety/" ||
          await page.getByRole("heading",{name:"Find legal help in El Paso",exact:true}).count() !== 0) {
        throw Error("Safety guide content or canonical regression");
      }
      for (const href of ["/el-paso-bicycle-accident-lawyers/","/el-paso-pedestrian-accident-lawyers/","/el-paso-personal-injury-lawyers/","/community-legal-resources/","/guides/el-paso-traffic-crash-statistics/","/guides/how-to-get-texas-crash-report-el-paso/","/guides/what-to-do-after-car-accident-el-paso/","https://www.txdot.gov/safety/bicycle-pedestrian-safety/bicycle-safety.html","https://www.txdot.gov/safety/bicycle-pedestrian-safety/pedestrian-safety.html","https://www.txdot.gov/safety/bicycle-pedestrian-safety/laws-regulations-faq.html","https://www.nhtsa.gov/road-safety/bicycle-safety","https://www.elpasotexas.gov/311","https://ep311anon.elpasotexas.gov/","https://www.txdot.gov/data-maps/crash-reports-records.html"]) {
        if (!links.includes(href)) throw Error("Missing safety resource: " + href);
      }
      console.log("PASS: community safety guide content, sources and links");
    }
    if (path.startsWith("/guides/") && path!=="/guides/") {
      await checkGuideSchema(page,path);
      console.log("PASS: rendered guide schema "+path);
    }
    if (path==="/guides/" && await page.locator("script#guide-article-schema").count()) throw Error("Schema leaked onto guide index");
    if(path.startsWith("/el-paso-")) {
      await checkPracticeSchema(page,path);
      console.log("PASS: rendered practice-area schema "+path);
    } else if(await page.locator("script#practice-area-schema").count()) {
      throw Error("Practice-area schema leaked onto "+path);
    }
    if(path.startsWith("/es/")) {
      await checkSpanishSchema(page,path);
      console.log("PASS: rendered Spanish schema "+path);
    } else if(await page.locator("script#spanish-legal-schema").count()) {
      throw Error("Spanish schema leaked onto "+path);
    }
    const bad = links.filter(value=>normalizeLink(value,paths)!==value);
    if (bad.length) throw Error(path+': noncanonical rendered links '+JSON.stringify([...new Set(bad)]));
    if (errors.some(e=>/hydration|hydrating|server[- ]rendered html|text content does not match|react error #(?:418|423|425)/i.test(e))) {
      throw Error(path+': hydration error '+JSON.stringify(errors));
    }
    console.log('PASS: rendered canonical links '+path);
    if (path === '/') {
      const target = '/es/abogados-de-accidentes-de-auto-el-paso/';

      await page.locator(
        '#homepage-spanish-legal-resources a[href="' + target + '"]'
      ).click();

      await page.waitForURL(base + target);
      await page.locator('#pasos-accidente-es').waitFor();
      await checkSpanishSchema(page,target);

      if (
        await page.locator('html').getAttribute('lang') !== 'es' ||
        await page.locator('link[rel="canonical"]').getAttribute('href') !==
          'https://www.elpasosbestlawyers.com' + target
      ) {
        throw Error('Homepage Spanish language navigation failed');
      }

      console.log('PASS: Homepage Spanish language navigation');
    }

    if (path==="/guides/el-paso-bicycle-pedestrian-safety/") {
      const target="/guides/el-paso-traffic-crash-statistics/";
      await page.locator('a[href="'+target+'"]').first().click();
      await page.waitForURL(base+target);
      await checkGuideSchema(page,target);
      await page.getByRole("link",{name:"All Guides",exact:true}).click();
      await page.waitForURL(base+"/guides/");
      await page.getByRole("heading",{name:"Texas Law Guides for El Paso Residents",exact:true}).waitFor();
      if(await page.locator("script#guide-article-schema").count()!==0) throw Error("Stale schema after guide navigation");
      console.log("PASS: guide schema changes on navigation and is removed on exit");
    }
    if (path === "/firm/carter-law-firm") {
      await page.locator('a[href="/"]').first().click();
      await page.waitForURL(base+"/");
      await page.locator("#homepage-spanish-legal-resources").waitFor();

      if (await page.locator("script#firm-profile-schema").count()) {
        throw Error("Stale firm schema after navigation");
      }

      console.log("PASS: firm schema removed on navigation");
    }
    if(path==="/el-paso-personal-injury-lawyers/") {
      const target="/el-paso-car-accident-lawyers/";

      await page.locator('a[href="'+target+'"]:visible').first().click();
      await page.waitForURL(base+target);
      await checkPracticeSchema(page,target);

      await page.goBack();
      await page.waitForURL(base+path);
      await checkPracticeSchema(page,path);

      await page.locator('nav[aria-label="Breadcrumb"] a[href="/"]').click();
      await page.waitForURL(base+"/");
      await page.locator("#homepage-spanish-legal-resources").waitFor();

      if(await page.locator("script#practice-area-schema").count()) {
        throw Error("Stale practice-area schema on homepage");
      }

      console.log("PASS: practice-area graph changes on navigation and is removed on exit");
    }
    await page.close();
  }


  for (const scenario of [
    { path: "/", reducedMotion: "no-preference" },
    { path: "/?utm_source=epbl-test", reducedMotion: "reduce" },
    { path: "/el-paso-personal-injury-lawyers/", reducedMotion: "no-preference" }
  ]) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: scenario.reducedMotion
    });

    let releaseScripts;
    const gate = new Promise(resolve => { releaseScripts = resolve; });

    try {
      const page = await context.newPage();
      const hydrationErrors = [];

      page.on("pageerror", error => {
        hydrationErrors.push(error.message);
      });

      page.on("console", message => {
        if (
          /hydration|hydrating|server[- ]rendered html|text content does not match|react error #(?:418|423|425)/i
            .test(message.text())
        ) {
          hydrationErrors.push(message.text());
        }
      });

      await page.route("**/*", async route => {
        const request = route.request();

        if (!request.url().startsWith(base + "/")) {
          return route.abort();
        }

        if (request.resourceType() === "script") {
          await gate;
        }

        return route.continue();
      });

      await page.goto(base + scenario.path, {
        waitUntil: "commit",
        timeout: 30000
      });

      await page.locator("#root h1").waitFor({
        state: "attached",
        timeout: 20000
      });

      await page.locator("#lead-form form").waitFor({
        state: "attached",
        timeout: 20000
      });

      await page.evaluate(() => {
        window.__epblSSRHeading = document.querySelector("#root h1");
        window.__epblSSRForm = document.querySelector("#lead-form form");
      });

      releaseScripts();

      await page.waitForFunction(() => {
        const heading = document.querySelector("#root h1");

        return heading && Object.keys(heading).some(
          key => key.startsWith("__reactFiber$")
        );
      }, {}, { timeout: 20000 });

      await page.waitForTimeout(750);

      const preserved = await page.evaluate(() => ({
        heading: window.__epblSSRHeading === document.querySelector("#root h1"),
        form: window.__epblSSRForm === document.querySelector("#lead-form form")
      }));

      if (!preserved.heading || !preserved.form || hydrationErrors.length) {
        throw Error(
          "Hydration pilot failed: " + scenario.path + " " +
          JSON.stringify({ preserved, hydrationErrors })
        );
      }

      if (scenario.path.startsWith("/?") || scenario.path === "/") {
        await page.getByRole("button", { name: "Open menu", exact: true }).click();

        await page.getByRole("navigation", {
          name: "Mobile navigation"
        }).waitFor();

        await page.getByRole("button", { name: "Close menu", exact: true }).click();
      } else {
        const input = page.locator("#lead-full-name");
        await input.fill("EPBL mock verification");

        if (await input.inputValue() !== "EPBL mock verification") {
          throw Error("Hydrated inquiry input is not working");
        }
      }

      console.log(
        "PASS: original SSR elements preserved and interactive " +
        scenario.path + " " + scenario.reducedMotion
      );

    } finally {
      releaseScripts();
      await context.close();
    }
  }


  {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true
    });

    try {
      const page = await context.newPage();

      await page.addInitScript(() => {
        const NativeObserver = window.IntersectionObserver;

        window.__epblMediaObserver = {
          observed: false,
          started: false
        };

        window.IntersectionObserver = class extends NativeObserver {
          observe(target) {
            if (target.id === "legal-media-feature") {
              this.epblMedia = true;
              window.__epblMediaObserver.observed = true;
            }

            return super.observe(target);
          }

          disconnect() {
            if (this.epblMedia) {
              window.__epblMediaObserver.started = true;
            }

            return super.disconnect();
          }
        };
      });

      await page.route("**/*", route => {
        return route.request().url().startsWith(base + "/")
          ? route.continue()
          : route.abort();
      });

      await page.goto(base + "/", {
        waitUntil: "domcontentloaded"
      });

      await page.waitForFunction(() =>
        window.__epblMediaObserver?.observed
      );

      await page.waitForTimeout(500);

      const early = await page.evaluate(() =>
        window.__epblMediaObserver.started
      );

      if (early) throw Error("Homepage media activated prematurely");

      const sections = page.locator("[data-epbl-lazy-layout]");

      if (await sections.count() !== 5) {
        throw Error("Unexpected deferred layout scope");
      }

      const styles = await sections.evaluateAll(elements =>
        elements.map(el => getComputedStyle(el).contentVisibility)
      );

      if (styles.some(value => value !== "auto")) {
        throw Error("Mobile layout optimization missing");
      }

      await page.locator("#legal-media-feature").evaluate(el =>
        el.scrollIntoView({ block: "start", behavior: "instant" })
      );

      await page.waitForFunction(() =>
        window.__epblMediaObserver.started
      );

      for (const id of [
        "resources",
        "community-resources-feature",
        "disclaimers"
      ]) {
        const heading = page.locator("#" + id + " h2").first();

        await heading.scrollIntoViewIfNeeded();

        if (!await heading.isVisible()) {
          throw Error("Deferred section failed to reveal: " + id);
        }
      }

      if (await page.locator("#resources a[href*='/guides/']").count() < 6) {
        throw Error("Homepage legal guide links missing");
      }

      console.log("PASS: mobile deferred layout and media activation");
      console.log("PASS: deferred homepage content and guide links preserved");

      await page.setViewportSize({ width: 1280, height: 900 });

      const desktop = await sections.evaluateAll(elements =>
        elements.map(el => getComputedStyle(el).contentVisibility)
      );

      if (desktop.some(value => value !== "visible")) {
        throw Error("Mobile optimization leaked to desktop");
      }

      console.log("PASS: desktop rendering unchanged");
    } finally {
      await context.close();
    }
  }

  for (const testPath of ["/", "/el-paso-personal-injury-lawyers/"]) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true
    });

    try {
      const page = await context.newPage();
      let widgetRequests = 0;

      await page.route("**/*", async route => {
        const url = route.request().url();

        if (url.startsWith(base + "/")) {
          return route.continue();
        }

        if (url.startsWith(
          "https://challenges.cloudflare.com/turnstile/v0/api.js"
        )) {
          widgetRequests++;

          return route.fulfill({
            status: 200,
            contentType: "application/javascript",
            body: 'window.turnstile = {' +
              'render(el) { el.setAttribute("data-epbl-test-turnstile", "true"); return "mock-widget"; },' +
              'remove() {}, reset() {} };'
          });
        }

        return route.abort();
      });

      await page.goto(base + testPath, {
        waitUntil: "domcontentloaded",
        timeout: 30000
      });

      await page.waitForFunction(() => {
        const root = document.getElementById("root");

        return root &&
          Object.keys(root).some(key =>
            key.startsWith("__reactContainer$")) &&
          root.querySelector("#lead-form form");
      }, {}, { timeout: 20000 });

      await page.waitForTimeout(500);

      if (widgetRequests !== 0 ||
          await page.locator("script[data-epbl-turnstile]").count()) {
        throw Error("Turnstile loaded prematurely: " + testPath);
      }

      await page.locator("#lead-form").evaluate(element =>
        element.scrollIntoView({ block: "start", behavior: "instant" })
      );

      await page.locator(
        '#lead-form [data-epbl-test-turnstile="true"]'
      ).waitFor({ state: "attached", timeout: 15000 });

      if (widgetRequests !== 1) {
        throw Error("Unexpected Turnstile loader count: " + testPath);
      }

      console.log("PASS: deferred security widget " + testPath);
    } finally {
      await context.close();
    }
  }
} finally {
  if(browser) await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
