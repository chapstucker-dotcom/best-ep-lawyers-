import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import { stripTypeScriptTypes } from "node:module";

const read = file => fs.readFileSync(file,"utf8").replace(/\r\n/g,"\n");
const plain = value => JSON.parse(JSON.stringify(value));
const logs = [];
const testConsole = { error: (...args)=>logs.push(args), warn: (...args)=>logs.push(args), log:()=>{} };
function loadService(file, names, sandbox = {}) {
  let js = stripTypeScriptTypes(read(file), {mode:"strip"});
  js = js.replace(/^import\s*\{[\s\S]*?\}\s*from\s*["'][^"']+["'];\s*/gm,"")
         .replace(/\bexport\s+(?=(?:async\s+)?(?:function|const|let|class)\b)/g,"");
  const context = vm.createContext({console:testConsole,URLSearchParams,...sandbox});
  vm.runInContext(js + "\n;globalThis.api = {" + names.join(",") + "};",context,{filename:file});
  return context.api;
}

const gaCalls=[];
const gaWindow={gtag:(...args)=>gaCalls.push(args)};
const ga=loadService("src/services/ga4Events.ts",["trackGa4Lead"],{window:gaWindow});
ga.trackGa4Lead();
assert.deepEqual(gaCalls,[["event","generate_lead"]]);
delete gaWindow.gtag;
assert.doesNotThrow(()=>ga.trackGa4Lead());
gaWindow.gtag=()=>{throw Error("blocked");};
assert.doesNotThrow(()=>ga.trackGa4Lead());
assert.doesNotThrow(()=>loadService("src/services/ga4Events.ts",["trackGa4Lead"]).trackGa4Lead());
console.log("PASS: GA4 conversion event has no explicit inquiry fields and failure is isolated");

const metaCalls=[];
const metaWindow={fbq:(...args)=>metaCalls.push(args)};
const meta=loadService("src/services/metaPixel.ts",["trackMetaLead","trackMetaPageView"],{window:metaWindow});
meta.trackMetaPageView();
meta.trackMetaLead();
assert.equal(metaCalls.length,3);
assert.equal(metaCalls[0][0],"init");
assert.match(metaCalls[0][1],/^\d+$/);
assert.deepEqual(metaCalls.slice(1),[["track","PageView"],["track","Lead"]]);
metaWindow.fbq=()=>{throw Error("blocked");};
assert.doesNotThrow(()=>meta.trackMetaPageView());
assert.doesNotThrow(()=>meta.trackMetaLead());
const noWindowMeta=loadService("src/services/metaPixel.ts",["trackMetaLead","trackMetaPageView"]);
assert.doesNotThrow(()=>noWindowMeta.trackMetaPageView());
assert.doesNotThrow(()=>noWindowMeta.trackMetaLead());
const scriptNodes=[];
const queueWindow={};
const queued=loadService("src/services/metaPixel.ts",["trackMetaLead","trackMetaPageView"],{
  window:queueWindow,document:{createElement:()=>({}),getElementsByTagName:()=>[],head:{appendChild:s=>scriptNodes.push(s)}}
});
queued.trackMetaPageView();
queued.trackMetaLead();
assert.equal(scriptNodes.length,1);
assert.deepEqual(plain(queueWindow.fbq.queue).slice(1),[["track","PageView"],["track","Lead"]]);
console.log("PASS: Meta init once, standard events only, blocked and unavailable tags do not throw");

const writes=[];
const failure={};
const supabase={
  from:table=>({insert:async rows=>{
    writes.push({table,rows:plain(rows)});
    if(failure[table]) throw failure[table];
    return {error:null};
  }})
};
const analytics=loadService("src/services/analyticsService.ts",["trackEvent"],{
  supabase,isSupabaseConfigured:true,
  window:{location:{pathname:"/firm/example",search:""}},
  document:{referrer:""},navigator:{userAgent:"QA mock"}
});
const uuid="11111111-1111-4111-8111-111111111111";
const context={market:"personal-injury",specialty:"car-accidents",leadId:"mock-never-transmit",page:"/el-paso-car-accident-lawyers/"};
assert.equal((await analytics.trackEvent(uuid,"listing_impression",context)).error,null);
assert.equal(writes.length,1);
assert.equal(writes[0].table,"attribution_events");
assert.equal(writes[0].rows[0].lead_id,null);
assert.equal(writes[0].rows[0].market,context.market);
assert.equal(writes[0].rows[0].specialty,context.specialty);
writes.length=0;
assert.equal((await analytics.trackEvent(uuid,"view",context)).error,null);
assert.equal(writes.length,1);
assert.equal(writes[0].table,"analytics");
assert.equal(writes[0].rows[0].event_type,"view");
writes.length=0;
assert.equal((await analytics.trackEvent(uuid,"profile_view",context)).error,null);
assert.deepEqual(writes.map(x=>x.table),["attribution_events","analytics"]);
assert.equal(writes[0].rows[0].action,"profile_view");
assert.equal(writes[1].rows[0].event_type,"view");
for(const action of ["click_phone","click_email","click_website"]){
  writes.length=0;
  assert.equal((await analytics.trackEvent(uuid,action,context)).error,null);
  assert.deepEqual(writes.map(x=>x.table),["attribution_events","analytics"]);
  assert.equal(writes[0].rows[0].action,action);
  assert.equal(writes[1].rows[0].event_type,action);
}
writes.length=0;
assert.equal((await analytics.trackEvent("text-based-firm","profile_view",context)).error,null);
assert.deepEqual(writes.map(x=>x.table),["attribution_events"]);
writes.length=0;
assert.ok((await analytics.trackEvent(uuid,"consultation_submit",context)).error);
assert.equal(writes.length,0);
console.log("PASS: listing/profile/contact attribution, legacy mapping, text IDs and blocked browser conversion");

writes.length=0;
failure.attribution_events=Error("transport failed");
assert.ok((await analytics.trackEvent(uuid,"click_phone",context)).error);
assert.deepEqual(writes.map(x=>x.table),["attribution_events","analytics"]);
delete failure.attribution_events;
writes.length=0;
failure.analytics=Error("legacy transport failed");
assert.ok((await analytics.trackEvent(uuid,"profile_view",context)).error);
assert.deepEqual(writes.map(x=>x.table),["attribution_events","analytics"]);
console.log("PASS: failure in either attribution sink does not bypass the other write");

const card=read("src/components/FirmCard.tsx");
const start=card.indexOf("  const handlePhoneClick");
const end=card.indexOf("\n  return (",start);
assert.ok(start>=0&&end>start,"Card handlers must exist");
const requests=[], actions=[], errors=[];
const pending = new Promise(()=>{});
let failTracking=false;
const loc={href:""};
const windowMock={location:loc,open:(...args)=>actions.push(args)};
const sandbox=vm.createContext({
 console:{error:(...args)=>errors.push(args)},firm:{id:uuid,phone:"5550100",website:"example.invalid"},
 attributionMarket:"personal-injury",attributionSpecialty:"car-accidents",
 resolveAttributionMarket:key=>({key}),
 trackEvent:(...args)=>{requests.push(plain(args));return failTracking?Promise.reject(Error("offline")):pending;},
 window:windowMock,onClick:()=>actions.push(["profile"])
});
vm.runInContext(stripTypeScriptTypes(card.slice(start,end),{mode:"strip"})+
 "\n;globalThis.handlers={handlePhoneClick,handleWebsiteClick,handleCardClick};",sandbox);
const handlers=sandbox.handlers;
let stopped=0;
const event={stopPropagation:()=>stopped++};
handlers.handlePhoneClick(event);
assert.equal(loc.href,"tel:5550100");
handlers.handleWebsiteClick(event);
assert.deepEqual(actions[0],["https://example.invalid","_blank","noopener,noreferrer"]);
handlers.handleCardClick();
assert.deepEqual(actions[1],["profile"]);
assert.equal(stopped,2);
assert.deepEqual(requests.map(x=>x[1]),["click_phone","click_website","view"]);
failTracking=true;
handlers.handleWebsiteClick(event);
assert.deepEqual(actions[2],["https://example.invalid","_blank","noopener,noreferrer"]);
await new Promise(resolve=>setTimeout(resolve,0));
assert.equal(errors.length,1);
console.log("PASS: phone, website and profile navigation occur without waiting for analytics");

const send=read("api/send-lead.ts");
assert.match(send,/for \(const recipient of assigned\)[\s\S]*?\.from\("attribution_events"\)\.insert\(\{[\s\S]*?lead_id: leadId, firm_id: recipient\.id, action: "consultation_submit"/);
console.log("PASS: trusted API source retains assignment-linked conversion");
console.log("PASS: ANALYTICS REGRESSION - MOCKS ONLY, NO PROVIDER OR DATABASE REQUESTS");
