// Quick self-check without a test runner: node scripts/selfcheck.mjs (Node >= 22.6 strips types).
import { detectSensitive, redactSensitive, luhnValid } from "../src/lib/validation/sensitive.ts";
import { canTransition } from "../src/lib/incidents/status.ts";
import { safeNext } from "../src/lib/server/redirect.ts";
import {
  assignableStaffIds,
  canAssignOthers,
  canEditAssignment,
  canTransitionCaseStatus,
  confirmationForDecision,
  isConclusiveDecision,
  isCoreVerified,
  needsSupervisorForStatus,
} from "../src/lib/office/rules.ts";
import assert from "node:assert/strict";

assert.equal(luhnValid("4539578763621486"), true);
assert.equal(detectSensitive("my card 4539 5787 6362 1486").kinds.includes("card"), true);
assert.equal(detectSensitive("OTP is 482913").blocking, true);
assert.equal(detectSensitive("my pin: 1234").blocking, true);
assert.equal(detectSensitive("BVN 22123456789").kinds.includes("bvn"), true);
assert.equal(detectSensitive("call 08012345678").found, false);
assert.equal(detectSensitive("ref 22123456789").blocking, false);
assert.match(redactSensitive("password is hunter2 ok").text, /\[REDACTED\] ok/);
assert.equal(canTransition("draft", "analyzing"), false);
assert.equal(canTransition("analyzing", "action_required"), true);

// Server-side redirect guard: every hostile input must fall back, relative paths pass through.
for (const bad of ["/.//evil.com", "/..//evil.com", "//evil.com", "/\\evil.com", "https://evil.com", "javascript:alert(1)", "/a\nb", "/\r\nx", "evil.com", ""]) {
  const out = safeNext(bad);
  assert.equal(out, "/dashboard", "should reject " + JSON.stringify(bad) + " got " + out);
}
assert.equal(safeNext("/incidents/x?y=1"), "/incidents/x?y=1");
assert.equal(safeNext("/reset-password"), "/reset-password");
assert.equal(safeNext(null, "/reset-password"), "/reset-password");
assert.equal(safeNext("//evil.com", "/reset-password"), "/reset-password");

// Office portal rules shared by server routes and demo mode.
assert.equal(canTransitionCaseStatus("new", "open"), true);
assert.equal(canTransitionCaseStatus("new", "resolved"), false, "resolve only through verification");
assert.equal(canTransitionCaseStatus("open", "waiting_customer"), true);
assert.equal(canTransitionCaseStatus("closed", "waiting_customer"), false);
assert.equal(needsSupervisorForStatus("resolved", "open"), true);
assert.equal(needsSupervisorForStatus("open", "closed"), true);
assert.equal(needsSupervisorForStatus("open", "waiting_customer"), false);
assert.equal(isConclusiveDecision("replacement_confirmed_unauthorized"), true);
assert.equal(isConclusiveDecision("no_replacement_found"), true);
assert.equal(isConclusiveDecision("unable_to_verify"), false);
assert.equal(isCoreVerified({ verification_checked_nin: true, verification_checked_biometrics: false }), false);
assert.equal(isCoreVerified({ verification_checked_nin: true, verification_checked_biometrics: true }), true);
assert.equal(confirmationForDecision("no_replacement_found"), "provider_denied");
assert.equal(confirmationForDecision("unable_to_verify"), "unconfirmed");
assert.equal(canAssignOthers("agent"), false);
assert.equal(canAssignOthers("supervisor"), true);
assert.equal(canEditAssignment("agent", null, "me"), true);
assert.equal(canEditAssignment("agent", "other", "me"), false);
assert.equal(canEditAssignment("supervisor", "other", "me"), true);
assert.deepEqual(assignableStaffIds("agent", null, "me", ["me", "other"]), ["me"]);
assert.deepEqual(assignableStaffIds("agent", "other", "me", ["me", "other"]), []);
assert.deepEqual(assignableStaffIds("office_admin", "other", "me", ["me", "other"]), ["me", "other"]);
console.log("selfcheck ok");
