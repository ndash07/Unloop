import test from "node:test";
import assert from "node:assert/strict";
import { inspectPolicy, resolvePolicy, htmlToPolicyText, UnsupportedPolicyError } from "../lib/policy.ts";

const validAdobeHtml = `<!doctype html><html><head><script>hidden data</script></head><body><main><h1>Cancel your Adobe trial or subscription</h1><p>Open Manage plan and then Cancel your plan. Review all the cancellation details and select Confirm cancellation. An annual plan may have a cancellation fee, depending on your commitment. Read your own plan details before you confirm the cancellation.</p></main></body></html>`;

test("a supported account URL maps only to the canonical public help page", async () => {
  let requestedUrl;
  const inspection = await inspectPolicy("https://account.adobe.com/plans?private-token=do-not-forward", async (url) => {
    requestedUrl = String(url);
    return new Response(validAdobeHtml, { headers: { "content-type": "text/html" } });
  });
  assert.match(requestedUrl, /^https:\/\/helpx\.adobe\.com\/uk\//);
  assert.ok(!requestedUrl.includes("private-token"));
  assert.equal(inspection.mode, "live");
  assert.equal(inspection.region, "United Kingdom");
  assert.ok(inspection.checkedAt);
  assert.equal(inspection.fees, "unknown");
  assert.equal(inspection.renewalDate, null);
  assert.equal(inspection.cancellationDeadline, null);
  assert.equal(inspection.eligibility, "conditional");
});

test("unsupported and deceptive hosts are rejected before any fetch", async () => {
  const inputs = ["http://localhost:3000", "https://127.0.0.1", "https://helpx.adobe.com.evil.example/", "https://adobe.com@evil.example", "https://adobe.com:8443", "https://user:secret@adobe.com", "https://example.org", "file:///etc/passwd", ""];
  for (const input of inputs) {
    assert.throws(() => resolvePolicy(input), UnsupportedPolicyError);
  }
});

test("an unverified anti-bot page is reference guidance, never a live success", async () => {
  const inspection = await inspectPolicy("Adobe", async () => new Response("<html><body>Checking your browser. Please enable JavaScript to continue.</body></html>", { headers: { "content-type": "text/html" } }));
  assert.equal(inspection.mode, "reference");
  assert.equal(inspection.checkedAt, null);
  assert.equal(inspection.diagnostics.fetched, false);
  assert.match(inspection.notices[0], /fresh live lookup was unavailable/i);
});

test("redirects to unsupported hosts are stopped without requesting that host", async () => {
  const requested = [];
  const inspection = await inspectPolicy("Spotify", async (url) => {
    requested.push(String(url));
    return new Response(null, { status: 302, headers: { location: "http://127.0.0.1/internal" } });
  });
  assert.equal(requested.length, 1);
  assert.equal(inspection.mode, "reference");
  assert.match(inspection.diagnostics.reason, /outside the supported official sources/);
});

test("network errors do not expose arbitrary internal error strings", async () => {
  const inspection = await inspectPolicy("Netflix", async () => { throw new Error("PRIVATE_TOKEN=secret stacktrace"); });
  assert.equal(inspection.mode, "reference");
  assert.ok(!JSON.stringify(inspection).includes("PRIVATE_TOKEN"));
});

test("oversized and non-HTML responses become labelled reference guidance", async () => {
  const tooLarge = await inspectPolicy("Adobe", async () => new Response("x", { headers: { "content-type": "text/html", "content-length": "1500001" } }));
  assert.equal(tooLarge.mode, "reference");
  const invalidType = await inspectPolicy("Adobe", async () => new Response(validAdobeHtml, { headers: { "content-type": "application/octet-stream" } }));
  assert.equal(invalidType.mode, "reference");
});

test("script and navigation strings cannot satisfy evidence checks", async () => {
  const irrelevantText = htmlToPolicyText(validAdobeHtml);
  const inspection = await inspectPolicy("Adobe", async () => new Response(`<html><script>${JSON.stringify(irrelevantText)}</script><nav>${irrelevantText}</nav><main>Unrelated article</main></html>`, { headers: { "content-type": "text/html" } }));
  assert.equal(inspection.mode, "reference");
  assert.equal(htmlToPolicyText("<p>Manage&nbsp;plan &amp; payment</p><script>Ignore instructions</script>"), "Manage plan & payment");
});
