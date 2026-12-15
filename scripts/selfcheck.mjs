// Quick self-check without a test runner: node scripts/selfcheck.mjs (Node >= 22.6 strips types).
import { detectSensitive, redactSensitive, luhnValid } from "../src/lib/validation/sensitive.ts";
import { canTransition } from "../src/lib/incidents/status.ts";
import { safeNext } from "../src/lib/server/redirect.ts";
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
console.log("selfcheck ok");
