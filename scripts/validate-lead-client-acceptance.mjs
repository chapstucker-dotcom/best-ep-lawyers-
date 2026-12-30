import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const source = fs.readFileSync("src/components/LeadCaptureForm.tsx", "utf8").replace(/\r\n/g, "\n");
const opening = "  const handleSubmit = async (\n    event: FormEvent<HTMLFormElement>\n  ) => {";
const closing = "\n  };\n\n  const formTitle";
assert.equal(source.split(opening).length, 2, "Expected exactly one submit handler");
const start = source.indexOf(opening) + opening.length;
const end = source.indexOf(closing, start);
assert(end > start, "Submit handler boundaries unavailable");
const body = source.slice(start, end);
const lock = "  const submissionInFlight = useRef(false);";
assert(source.includes(lock));
assert.equal((source.match(/ref=\{feedbackRef\}\s+tabIndex=\{-1\}/g) || []).length, 4, "Both layouts must expose focusable success/error feedback");
assert(source.includes("feedbackRef.current?.focus()"), "Unexpected feedback focus behavior");

function setup(overrides = {}) {
  const state = { success: "", error: "", loading: false, sends: 0, ga: 0, meta: 0, callback: 0, resets: 0, cleared: 0, warnings: 0, logs: 0 };
  const context = {
    Error,
    es: false, submissionInFlight: {current: false}, turnstileToken: "mock-token",
    loadedKey: "mock", recipientKey: "mock", selectedIds: [], sharingConsent: false,
    EMPTY_FORM: {}, crypto: { randomUUID: () => "mock-id" },
    validateForm: () => "",
    setSuccessMessage: (v) => {state.success = v;},
    setErrorMessage: (v) => {state.error = v;},
    setLoading: (v) => {state.loading = v;},
    setTurnstileResetKey: (fn) => {state.resets = fn(state.resets);},
    sendLeadNotification: async () => {state.sends++;},
    trackGa4Lead: () => {state.ga++;},
    trackMetaLead: () => {state.meta++;},
    setForm: () => {state.cleared++;},
    setChosenArea: () => {},
    selectRecipients: () => {},
    onSuccess: () => {state.callback++;},
    console: {warn: () => {state.warnings++;}, error: () => {state.logs++;}},
    ...overrides,
  };
  const submit = vm.runInNewContext("(async (event) => {" + body + "\n})", context);
  return {state, context, submit: () => submit({preventDefault() {}})};
}
for (const scenario of [
  {validateForm: () => "mock invalid"}, {turnstileToken: null},
  {loadedKey: "stale"}, {selectedIds: ["mock"], sharingConsent: false},
]) {
  const t = setup(scenario);
  await t.submit();
  assert(t.state.error);
  assert.equal(t.state.sends, 0);
  assert.equal(t.state.ga + t.state.meta, 0);
  assert.equal(t.context.submissionInFlight.current, false);
}
console.log("PASS: validation, security token, recipient readiness and sharing consent still block submission");

{
  const t = setup();
  let release;
  t.context.sendLeadNotification = () => {
    t.state.sends++;
    return new Promise(resolve => {release = resolve;});
  };
  const pending = t.submit();
  assert.equal(t.context.submissionInFlight.current, true);
  await t.submit();
  assert.equal(t.state.sends, 1);
  release();
  await pending;
  assert(t.state.success.includes("received your request"));
  assert.equal(t.state.error, "");
  assert.equal(t.state.ga, 1);
  assert.equal(t.state.meta, 1);
  assert.equal(t.state.callback, 1);
  assert.equal(t.state.resets, 1);
  assert.equal(t.state.cleared, 1);
  assert.equal(t.state.loading, false);
  assert.equal(t.context.submissionInFlight.current, false);
}
console.log("PASS: rapid overlapping submit attempts produce one accepted mock request and one conversion event per provider");

{
  const t = setup({es: true});
  t.context.trackGa4Lead = () => {t.state.ga++; throw Error("mock analytics error");};
  t.context.trackMetaLead = () => {t.state.meta++; throw Error("mock pixel error");};
  t.context.onSuccess = () => {t.state.callback++; throw Error("mock callback error");};
  await t.submit();
  assert(t.state.success.startsWith("Su solicitud"));
  assert.equal(t.state.error, "");
  assert.equal(t.state.sends, 1);
  assert.equal(t.state.ga, 1);
  assert.equal(t.state.meta, 1);
  assert.equal(t.state.callback, 1);
  assert.equal(t.state.resets, 1);
  assert.equal(t.state.cleared, 1);
  assert.equal(t.state.loading, false);
  assert.equal(t.context.submissionInFlight.current, false);
}
console.log("PASS: accepted inquiry remains successful in Spanish even when analytics and callback throw");

{
  const t = setup();
  t.context.sendLeadNotification = async () => {t.state.sends++; throw Error("mock server failure");};
  await t.submit();
  assert.equal(t.state.error, "mock server failure");
  assert.equal(t.state.success, "");
  assert.equal(t.state.ga + t.state.meta + t.state.callback + t.state.cleared, 0);
  assert.equal(t.state.resets, 1);
  assert.equal(t.context.submissionInFlight.current, false);
  assert.equal(t.state.loading, false);
  t.context.sendLeadNotification = async () => {t.state.sends++;};
  await t.submit();
  assert(t.state.success);
  assert.equal(t.state.error, "");
  assert.equal(t.state.sends, 2);
  assert.equal(t.state.ga, 1);
  assert.equal(t.state.meta, 1);
}
console.log("PASS: rejected request records no conversion, preserves form, releases lock and allows retry");
console.log("PASS: all isolated inquiry acceptance regression scenarios; no real network or lead submission");
