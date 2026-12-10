import assert from "node:assert/strict";
import test from "node:test";
import {
  createDemoSession,
  demoSessionCookie,
  freshDemoAccount,
  isSameOriginRequest,
  parseDemoAction,
  publicDemoAccount,
  sessionFromCookie,
} from "../lib/demo-account.ts";

test("a fresh demo account renews in three calendar days, including year boundaries", () => {
  assert.equal(freshDemoAccount(new Date("2026-12-30T20:00:00Z")).renewalDate, "2027-01-02");
});

test("cancellation requires explicit confirmation and cannot target an arbitrary account", () => {
  assert.throws(() => parseDemoAction({ action: "cancel" }), /Confirm cancellation/);
  assert.throws(() => parseDemoAction({ action: "cancel", confirmed: "true" }), /Confirm cancellation/);
  assert.throws(() => parseDemoAction({ action: "cancel", confirmed: true, accountId: "someone-else" }), /sample FlowMusic/);
  assert.deepEqual(parseDemoAction({ action: "cancel", confirmed: true }), { action: "cancel", confirmed: true });
  assert.deepEqual(parseDemoAction({ action: "reset" }), { action: "reset" });
});

test("cross-site action requests are rejected", () => {
  assert.equal(isSameOriginRequest(new Request("https://unloop.test/api/demo-account", { headers: { origin: "https://bad.test" } })), false);
  assert.equal(isSameOriginRequest(new Request("https://unloop.test/api/demo-account", { headers: { origin: "https://unloop.test" } })), true);
  assert.equal(isSameOriginRequest(new Request("https://unloop.test/api/demo-account", { headers: { "sec-fetch-site": "cross-site" } })), false);
});

test("demo sessions use opaque 192-bit identifiers and secure HttpOnly cookies", () => {
  const session = createDemoSession();
  assert.match(session, /^[a-f0-9]{48}$/);
  assert.notEqual(createDemoSession(), session);
  assert.equal(sessionFromCookie(`other=x; unloop_demo_session=${session}`), session);
  assert.equal(sessionFromCookie("unloop_demo_session=forged"), null);
  const cookie = demoSessionCookie(session, "https://unloop.test");
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  assert.match(cookie, /; Secure/);
  assert.doesNotMatch(demoSessionCookie(session, "http://localhost:4173"), /; Secure/);
});

test("cancelled records report renewal stopped and preserve the server confirmation", () => {
  const record = publicDemoAccount({
    status: "cancelled", renewalDate: "2026-12-13", accessUntil: "2026-12-13",
    confirmationId: "DEMO-01234567", cancelledAt: "2026-12-10T18:00:00.000Z",
  });
  assert.equal(record.autoRenew, false);
  assert.equal(record.mode, "demo");
  assert.equal(record.confirmationId, "DEMO-01234567");
  assert.equal(record.accessUntil, "2026-12-13");
});
