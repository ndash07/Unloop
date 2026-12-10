import test from "node:test";
import assert from "node:assert/strict";
import { discoverCancellation, extractCancellationPage } from "../lib/cancellation-discovery.ts";
import { publicUrl, isPublicAddress, resolvePublicAddresses, isReadablePage, isAccountDestination, sameSite } from "../lib/public-web.ts";
import { inspectWebsite } from "../lib/website-inspection.ts";

const homepage = '<h1>Example service</h1><footer><a href="/help">Help centre</a></footer>';
const help = '<h1>Help centre</h1><a href="/help/cancel-membership">Cancel membership</a>';
const article = `<main><h1>Cancel your membership</h1><p>To cancel your membership, open your account and manage your plan.</p><h2>For subscriptions purchased on our website</h2><ol><li>Sign in and open Account.</li><li>Select Manage subscription.</li><li>Choose Cancel subscription and review any annual commitment fee.</li><li>Confirm only if the terms suit you, then check for confirmation.</li></ol><p>Monthly payments may be part of an annual commitment.</p><a href="/account/billing">Manage your subscription</a></main>`;

test("follows actual public links and returns an intact cited sequence and account destination", async () => {
  const visited = [];
  const fixtures = { "https://example.com/": homepage, "https://example.com/help": help, "https://example.com/help/cancel-membership": article };
  const result = await discoverCancellation("example.com", async (url) => {
    visited.push(url);
    assert.ok(fixtures[url], `No invented path: ${url}`);
    return { url, html: fixtures[url] };
  });
  assert.equal(result.discovery.status, "found");
  assert.equal(result.steps.length, 4);
  assert.match(result.steps[2], /annual commitment/);
  assert.equal(result.discovery.accountUrl, "https://example.com/account/billing");
  assert.equal(result.discovery.stepsSourceUrl, "https://example.com/help/cancel-membership");
  assert.equal(result.discovery.stepHeading, "For subscriptions purchased on our website");
  assert.equal(visited.length, 3);
  assert.equal(result.fees, "unknown");
  assert.equal(result.renewalDate, null);
  assert.equal(result.cancellationDeadline, null);
});

test("account paths and query tokens never reach requests or saved evidence", async () => {
  const visited = [];
  const result = await discoverCancellation("https://example.com/account/secret?token=PRIVATE#PRIVATE", async (url) => {
    visited.push(url);
    return { url, html: '<p>Welcome</p><a href="/help?token=PRIVATE">Help</a><a href="/unsubscribe/PRIVATE">Cancel subscription</a>' };
  });
  assert.deepEqual(visited, ["https://example.com/"]);
  assert.ok(!JSON.stringify(result).includes("PRIVATE"));
  assert.equal(result.discovery.status, "not_found");
});

test("does not turn marketing, navigation, scripts, hidden text or forms into instructions", () => {
  const extracted = extractCancellationPage(`<h1>A great subscription</h1><p>Enjoy great benefits and cancel anytime, no questions asked.</p><nav><p>To cancel your plan click account.</p></nav><script>${article}</script><div hidden>${article}</div><form>${article}<input value="PRIVATE"></form>`, "https://example.com/", "https://example.com/");
  assert.equal(extracted.excerpt, "");
  assert.deepEqual(extracted.steps, []);
});

test("keeps device-specific flows separate and leaves paragraphs as passages", () => {
  const extracted = extractCancellationPage(`<h1>Cancel your subscription</h1><h2>Apple subscriptions</h2><ol><li>Open Settings.</li><li>Tap Cancel subscription.</li></ol><h2>Website subscriptions</h2><ol><li>Open Account.</li><li>Select Cancel subscription.</li></ol>`, "https://example.com/help/cancel", "https://example.com/");
  assert.equal(extracted.heading, "Apple subscriptions");
  assert.deepEqual(extracted.steps, ["Open Settings.", "Tap Cancel subscription."]);
  const paragraphs = extractCancellationPage('<p>To cancel your subscription contact our support team from your account.</p>', "https://example.com/help", "https://example.com/");
  assert.deepEqual(paragraphs.steps, []);
  assert.match(paragraphs.excerpt, /contact our support/);
});

test("help-centre billing categories are crawlable, not account destinations", () => {
  assert.equal(isAccountDestination(new URL("https://help.example.com/billing")), false);
  assert.equal(isReadablePage(new URL("https://help.example.com/billing")), true);
  assert.equal(isAccountDestination(new URL("https://example.com/account/manage")), true);
  const page = extractCancellationPage('<a href="/integrations/copilot">Copilot help</a><a href="/">Help center</a><a href="/plans">Plans</a>', "https://help.example.com/", "https://example.com/");
  assert.ok(page.links.find(link => link.label === "Help center").score > page.links.find(link => link.label === "Copilot help").score);
});

test("does not follow deceptive hosts, unrelated billing sites or subscription mutations", async () => {
  const visited = [];
  const result = await discoverCancellation("example.com", async (url) => {
    visited.push(url);
    return { url, html: '<a href="https://example.com.evil.com/help">Help</a><a href="https://billing.other.com/help">Cancel subscription</a><a href="/api/cancel">Cancel plan</a><a href="/help/confirm-cancellation">Confirm cancellation</a><a href="/cancel">Cancel subscription</a>' };
  });
  assert.equal(visited.length, 1);
  assert.equal(result.discovery.status, "not_found");
  assert.equal(sameSite("https://one.github.io", "https://two.github.io"), false);
  assert.equal(sameSite("https://example.co.uk", "https://help.example.co.uk"), true);
});

test("blocked pages and network failure never become live cancellation guidance", async () => {
  const blocked = await discoverCancellation("example.com", async (url) => ({ url, html: "<h1>Checking your browser</h1><p>Please enable JavaScript</p>" }));
  assert.equal(blocked.mode, "unavailable");
  assert.deepEqual(blocked.sources, []);
  const failed = await discoverCancellation("example.com", async () => { throw new Error("SECRET internal address"); });
  assert.equal(failed.discovery.status, "unavailable");
  assert.ok(!JSON.stringify(failed).includes("SECRET"));
});

test("unsafe redirected results are rejected before extraction", async () => {
  for (const url of ["https://127.0.0.1/", "https://evil.com/help", "https://example.com/account", "http://example.com/help"]) {
    const result = await discoverCancellation("example.com", async () => ({ url, html: article }));
    assert.equal(result.discovery.status, "unavailable");
    assert.equal(result.steps.length, 0);
  }
});

test("crawl budget and caller abort bound work", async () => {
  let calls = 0;
  const result = await discoverCancellation("example.com", async (url) => {
    calls++;
    return { url, html: Array.from({ length: 30 }, (_, i) => `<a href="/help/page-${i}">Help ${i}</a>`).join("") };
  });
  assert.equal(calls, 8);
  assert.equal(result.discovery.limited, true);
  const controller = new AbortController(); controller.abort();
  await discoverCancellation("example.com", async () => { assert.fail("Aborted requests must not fetch"); }, controller.signal);
});

test("public URLs and DNS exclude local, mixed, reserved and mapped addresses", async () => {
  for (const input of ["", "localhost", "http://example.com", "file:///etc/passwd", "https://user:secret@example.com", "https://127.1", "https://[::1]", "https://example.com:8443", "https://metadata.internal", "https://example.com\\@localhost"]) {
    assert.throws(() => publicUrl(input));
  }
  for (const ip of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "192.168.1.2", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1", "192.0.2.1", "::1", "fe80::1", "fc00::1", "::ffff:127.0.0.1", "2001:db8::1"]) assert.equal(isPublicAddress(ip), false, ip);
  assert.equal(isPublicAddress("93.184.216.34"), true);
  await assert.rejects(resolvePublicAddresses("example.com", async () => [{ address: "93.184.216.34", family: 4 }, { address: "127.0.0.1", family: 4 }]));
  assert.equal(isReadablePage(new URL("https://example.com/help/%63onfirm-cancellation")), false);
});

test("known adapters still use their allowlisted sources and reference fallbacks", async () => {
  const result = await inspectWebsite("Adobe", { policyFetcher: async () => { throw new Error("offline"); }, reader: async () => { assert.fail("Known services must use the existing allowlist"); } });
  assert.equal(result.mode, "reference");
  assert.equal(result.sources.length, 2);
  assert.equal(result.discovery, undefined);
});
