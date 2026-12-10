import type { PolicyInspection, PolicySource } from "./policy-types";

export const SUPPORTED_SERVICES = ["Spotify", "Netflix", "Adobe"] as const;

const REFERENCE_CHECKED_AT = "2026-12-10";
const MAX_RESPONSE_BYTES = 1_500_000;
const MAX_TEXT_LENGTH = 70_000;
const REQUEST_TIMEOUT_MS = 9_000;
const SOURCE_HOSTS = new Set([
  "support.spotify.com",
  "help.netflix.com",
  "helpx.adobe.com",
]);

type PolicyDefinition = {
  merchant: (typeof SUPPORTED_SERVICES)[number];
  hosts: string[];
  source: PolicySource;
  coreEvidence: RegExp[];
  summary: string;
  accessAfterCancellation: string;
  steps: string[];
  notices: string[];
  region: "United Kingdom" | "General help guidance";
  additionalSources?: { source: PolicySource; coreEvidence: RegExp[] }[];
};

// These are reviewed public instructions, not terms of any visitor's account.
// A live request validates the source before using these structured summaries.
const POLICIES: PolicyDefinition[] = [
  {
    merchant: "Spotify",
    region: "United Kingdom",
    hosts: ["spotify.com", "www.spotify.com", "support.spotify.com", "accounts.spotify.com", "open.spotify.com"],
    source: {
      title: "Spotify: How to cancel Premium plans",
      url: "https://support.spotify.com/uk/article/cancel-premium/",
      excerpt: "Cancel your Premium plan any time on your account page.",
    },
    coreEvidence: [/cancel your premium plan/i, /manage your plan/i, /next billing date/i, /partner company/i],
    summary: "Spotify provides an account cancellation route for Premium plans. First check who bills you and whether you manage the plan.",
    accessAfterCancellation: "Paid Premium normally continues until the next billing date. Cancelling a zero-priced trial can end Premium immediately.",
    steps: [
      "Sign in to the Spotify account that holds the subscription.",
      "Open Manage your plan and choose Cancel subscription.",
      "Follow the remaining screens and check the resulting plan status.",
      "If a partner bills you, use the provider details shown under Payment instead.",
    ],
    notices: [
      "Family or Duo members can leave a plan; the plan manager must cancel the shared subscription.",
      "Trial cancellation can end access immediately. Check your own plan before confirming.",
    ],
  },
  {
    merchant: "Netflix",
    region: "General help guidance",
    hosts: ["netflix.com", "www.netflix.com", "help.netflix.com"],
    source: {
      title: "Netflix: How to cancel Netflix",
      url: "https://help.netflix.com/en/node/407",
      excerpt: "You can cancel your Netflix account at any time.",
    },
    coreEvidence: [/cancel your netflix account/i, /finish cancellation/i, /end of the billing period/i, /payment partner/i],
    summary: "Netflix provides a membership cancellation flow. Accounts billed by a payment partner may need to be cancelled with that partner.",
    accessAfterCancellation: "Access normally continues through the remaining paid billing period. An account already on hold can close immediately.",
    steps: [
      "Sign in and open Manage your membership.",
      "Choose Cancel, then complete Finish Cancellation.",
      "Check the confirmation email and the end date in your account.",
      "If no cancellation option appears, follow the payment partner instructions under Membership.",
    ],
    notices: [
      "Deleting the app or signing out does not cancel membership.",
      "Pausing membership is temporary and can restart billing; check whether you selected pause or cancellation.",
    ],
  },
  {
    merchant: "Adobe",
    region: "United Kingdom",
    hosts: ["adobe.com", "www.adobe.com", "helpx.adobe.com", "account.adobe.com"],
    source: {
      title: "Adobe: Cancel your trial or subscription",
      url: "https://helpx.adobe.com/uk/account/individual/subscriptions-and-plans/renewals-and-cancellations/cancel-adobe-subscription.html",
      excerpt: "Review the cancellation details and then select Confirm cancellation.",
    },
    coreEvidence: [/cancel your (?:adobe )?(?:trial|subscription|plan)/i, /manage plan/i, /confirm cancellation/i, /annual plan/i],
    summary: "Adobe's UK guidance allows direct subscribers to start cancellation in their account. The outcome depends on the plan, purchase date and contract commitment.",
    accessAfterCancellation: "Access and any cancellation charge depend on the exact plan and commitment. Read the account's cancellation review before confirming.",
    steps: [
      "Sign in to your Adobe account and find Plans and payment.",
      "Open Manage plan for the subscription and choose Cancel your plan.",
      "Review the plan details, cancellation reason and any charge shown.",
      "Confirm only after reviewing the outcome, then check the confirmation email or account status.",
    ],
    notices: [
      "An annual commitment paid monthly may carry a cancellation charge. Monthly payments do not necessarily mean a monthly contract.",
      "Third-party purchases use that provider's cancellation process. Payment processing can temporarily prevent cancellation.",
    ],
    additionalSources: [{
      source: {
        title: "Adobe UK: Subscription terms and refunds",
        url: "https://helpx.adobe.com/uk/account/individual/terms-policies-and-regulations/adobe-subscription-terms.html",
        excerpt: "A refund depends on when you cancel and the type of subscription you purchased.",
        summary: "UK guidance distinguishes a monthly plan with no annual commitment from an annual plan paid monthly or in advance. Annual plans paid monthly can incur a charge based on the remaining commitment. When paid access ends depends on cancellation timing; some early annual-plan cancellations include two extra months of access.",
      },
      coreEvidence: [/annual,? billed monthly plan/i, /monthly plan with no annual commitment/i, /cancellation fee/i, /two more months/i],
    }],
  },
];

export class UnsupportedPolicyError extends Error {
  constructor() {
    super("This demo can inspect Spotify, Netflix and Adobe. Enter one of those services or its official website.");
    this.name = "UnsupportedPolicyError";
  }
}

export function resolvePolicy(input: string): PolicyDefinition {
  const value = input.trim();
  if (!value || value.length > 2048) throw new UnsupportedPolicyError();
  const byName = POLICIES.find((entry) => entry.merchant.toLowerCase() === value.toLowerCase());
  if (byName) return byName;
  let url: URL;
  try {
    url = new URL(value.includes("://") ? value : `https://${value}`);
  } catch {
    throw new UnsupportedPolicyError();
  }
  // Only a merchant identity is accepted; query strings and account paths are
  // never forwarded. The fetch always uses the canonical public help page.
  if (url.protocol !== "https:" || url.username || url.password || (url.port && url.port !== "443")) {
    throw new UnsupportedPolicyError();
  }
  const policy = POLICIES.find((entry) => entry.hosts.includes(url.hostname.toLowerCase()));
  if (!policy) throw new UnsupportedPolicyError();
  return policy;
}

export function htmlToPolicyText(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|svg|noscript|nav|footer|header)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#(?:39|x27);|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, code: string) => {
      const n = Number(code);
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : " ";
    })
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_TEXT_LENGTH);
}

function assertSourceUrl(rawUrl: string): URL {
  const url = new URL(rawUrl);
  if (url.protocol !== "https:" || !SOURCE_HOSTS.has(url.hostname) || url.username || url.password || (url.port && url.port !== "443")) {
    throw new Error("The help page redirected outside the supported official sources.");
  }
  return url;
}

async function readBoundedBody(response: Response): Promise<string> {
  const declaredLength = Number(response.headers.get("content-length"));
  if (declaredLength > MAX_RESPONSE_BYTES) throw new Error("The help page was too large to inspect safely.");
  const contentType = response.headers.get("content-type") ?? "";
  if (!/text\/html|application\/xhtml\+xml|text\/plain/i.test(contentType)) {
    throw new Error("The help page did not return readable web content.");
  }
  if (!response.body) throw new Error("The help page returned no content.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let totalBytes = 0;
  let body = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_RESPONSE_BYTES) throw new Error("The help page was too large to inspect safely.");
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();
    return body;
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}

async function fetchSource(url: string, fetcher: typeof fetch): Promise<{ text: string; url: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    let current = assertSourceUrl(url);
    for (let redirects = 0; redirects <= 3; redirects += 1) {
      const response = await fetcher(current.href, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          Accept: "text/html,application/xhtml+xml;q=0.9,text/plain;q=0.8",
          "Accept-Language": "en-GB,en;q=0.9",
          "User-Agent": "Unloop-Demo/1.0 (public cancellation policy lookup)",
        },
      });
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        await response.body?.cancel();
        const location = response.headers.get("location");
        if (!location) throw new Error("The help page returned an incomplete redirect.");
        current = assertSourceUrl(new URL(location, current).href);
        continue;
      }
      if (!response.ok) {
        await response.body?.cancel();
        throw new Error(`The official help page returned HTTP ${response.status}.`);
      }
      return { text: htmlToPolicyText(await readBoundedBody(response)), url: current.href };
    }
    throw new Error("The help page redirected too many times.");
  } catch (error) {
    if (controller.signal.aborted) throw new Error("The official help page took too long to respond.");
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export async function inspectPolicy(input: string, fetcher: typeof fetch = fetch): Promise<PolicyInspection> {
  const policy = resolvePolicy(input);
  const result: PolicyInspection = {
    merchant: policy.merchant,
    title: `${policy.merchant} cancellation guide`,
    mode: "reference",
    checkedAt: null,
    referenceCheckedAt: REFERENCE_CHECKED_AT,
    region: policy.region,
    summary: policy.summary,
    eligibility: "conditional",
    billingDetails: "unknown",
    renewalDate: null,
    cancellationDeadline: null,
    fees: "unknown",
    accessAfterCancellation: policy.accessAfterCancellation,
    steps: [...policy.steps],
    notices: [
      "Public policy only. Your price, renewal date, deadline and exact cancellation eligibility require your account details.",
      ...policy.notices,
    ],
    sources: [{ ...policy.source, mode: "reference", checkedAt: null, referenceCheckedAt: REFERENCE_CHECKED_AT }],
    diagnostics: { fetched: false },
  };
  // Each source gets its own result. A blocked terms page cannot hide a
  // successful cancellation-page fetch, or be presented as freshly verified.
  const additionalChecks = Promise.all((policy.additionalSources ?? []).map(async (definition) => {
    const source: PolicySource = { ...definition.source, mode: "reference", checkedAt: null, referenceCheckedAt: REFERENCE_CHECKED_AT };
    try {
      const fetched = await fetchSource(source.url, fetcher);
      if (fetched.text.length < 200 || !definition.coreEvidence.every((pattern) => pattern.test(fetched.text))) return source;
      source.mode = "live";
      source.checkedAt = new Date().toISOString();
      source.url = fetched.url;
    } catch {
      // Reference text remains labelled with its original review date.
    }
    return source;
  }));
  try {
    const source = await fetchSource(policy.source.url, fetcher);
    const matches = policy.coreEvidence.every((pattern) => pattern.test(source.text));
    if (!matches || source.text.length < 200) {
      throw new Error("The page loaded, but its cancellation instructions could not be verified from the returned content.");
    }
    result.mode = "live";
    result.checkedAt = new Date().toISOString();
    result.diagnostics.fetched = true;
    result.sources[0].url = source.url;
    result.sources[0].mode = "live";
    result.sources[0].checkedAt = result.checkedAt;
  } catch (error) {
    const reason = error instanceof Error ? error.message : "The official help page could not be reached.";
    // Avoid returning arbitrary network/internal exception strings to the user.
    result.diagnostics.reason = /^(The (?:official )?help page|The page loaded)/.test(reason)
      ? reason
      : "The official help page could not be reached from this demo.";
    result.notices.unshift(`Reference guidance reviewed on ${REFERENCE_CHECKED_AT}. A fresh live lookup was unavailable; open the source to check for changes.`);
  }
  const additionalSources = await additionalChecks;
  result.sources.push(...additionalSources);
  if (result.mode === "live" && additionalSources.some((source) => source.mode !== "live")) {
    result.notices.push("The cancellation page was checked live. Additional terms guidance is a dated reference where a source is marked Reference.");
  }
  return result;
}
