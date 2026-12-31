import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { elPasoDate, selectCommunityAnnouncements } from "../src/data/communityAnnouncements.ts";

const today = "2026-12-30";
assert.equal(elPasoDate(new Date("2026-12-31T05:00:00Z")), today);
assert.equal(elPasoDate(new Date("2026-12-31T07:00:00Z")), "2026-12-31");

const row = (id, submission_type, event_date, created_at = "2026-12-01") =>
  ({ id, submission_type, event_date, created_at });

const data = [
  row("later", "Event", "2027-01-10"),
  row("past", "Event", "2026-12-29"),
  row("program", "Program", null),
  row("invalid", "Event", "2027-02-30"),
  row("missing", "Event", null),
  row("today", "Event", today),
  row("resource", "Resource", null, "2026-12-02")
];

const ids = filter =>
  selectCommunityAnnouncements(data, filter, today).map(x => x.id);

assert.deepEqual(ids("All"), ["today", "later", "resource", "program"]);
assert.deepEqual(ids("Event"), ["today", "later"]);
assert.deepEqual(ids("Program"), ["program"]);
assert.deepEqual(ids("Resource"), ["resource"]);
assert.equal(data.length, 7);
assert.equal(data[0].id, "later");

const hub = readFileSync("dist/community-legal-resources/index.html", "utf8");
const recovery = readFileSync("dist/support-and-recovery/index.html", "utf8");

for (const token of [
  'id="community-updates"',
  'id="community-submission"',
  "El Paso County Veterans Assistance",
  "Texas Workforce Commission - Wage Claims",
  "2-1-1 Texas",
  "/support-and-recovery/",
  "City of El Paso - Fair Housing",
  "Consumer Financial Protection Bureau"
]) assert(hub.includes(token), "Missing hub content: " + token);

for (const token of [
  "2-1-1 Texas",
  "City of El Paso - Community and Homeless Assistance",
  "/community-legal-resources/#community-submission"
]) assert(recovery.includes(token), "Missing recovery content: " + token);

console.log("PASS: Community resources, event ordering, expiration, timezone, filters and public HTML.");
