import { load } from "cheerio";
import type { PolicyInspection } from "./policy-types.ts";
import { isAccountDestination, isReadablePage, publicUrl, readPublicPage, sameSite, type PublicPageReader } from "./public-web.ts";

const MAX_PAGES = 8;
const CANCEL = /\b(?:cancel(?:ling|ing|lation|led|ed|lations)?|stop(?:ping)? (?:your |the )?(?:subscription|membership|renewal)|turn(?:ing)? off (?:auto.?renew|renewal))\b/i;
const PLAN = /\b(?:subscriptions?|memberships?|plans?|premium|renewal|recurring)\b/i;
const HELP = /\b(?:help|support|faq|contact|billing|terms|polic(?:y|ies))\b/i;
const clean = (text: string) => text.replace(/\s+/g, " ").trim();
type Link = { url: string; label: string; score: number };
type Extracted = { title: string; excerpt: string; steps: string[]; heading: string; links: Link[]; accounts: Link[]; blocked: boolean };

/** Website text is quoted data, never instructions to a model or executable HTML. */
export function extractCancellationPage(html: string, pageUrl: string, website: string): Extracted {
  const $ = load(html);
  const title = clean($("h1").first().text() || $("title").text()).slice(0, 180) || new URL(pageUrl).hostname;
  $("script, style, svg, noscript, template, form, input, textarea, select, [hidden], [aria-hidden='true'], [style*='display:none'], [style*='display: none']").remove();
  const links: Link[] = [];
  const accounts: Link[] = [];
  $("a[href]").slice(0, 600).each((_, element) => {
    const label = clean($(element).text()).slice(0, 180);
    const raw = $(element).attr("href") ?? "";
    try {
      const original = new URL(raw, pageUrl);
      if (original.search || !label) return;
      const url = publicUrl(raw, pageUrl);
      if (!sameSite(website, url.href)) return;
      const score = (CANCEL.test(label + " " + url.pathname) ? 100 : 0) +
        (PLAN.test(label) || /billing/i.test(label) ? 30 : 0) +
        (/^(?:help(?: cent(?:er|re))?|support|customer support)$/i.test(label) ? 40 : 0) +
        (HELP.test(label + " " + url.hostname + " " + url.pathname) ? 10 : 0);
      if (isAccountDestination(url)) accounts.push({ url: url.href, label, score });
      else if (score && isReadablePage(url)) links.push({ url: url.href, label, score });
    } catch { /* Ignore unsafe, private, external or non-HTTP links. */ }
  });
  $("nav, header, footer, aside, [role='navigation']").remove();
  const text = clean($("body").text()).slice(0, 100_000);
  const blocked = /checking your browser|verify (?:that )?you are human|access denied|enable javascript|captcha/i.test(title + " " + text.slice(0, 600)) && text.length < 3000;
  const passages: string[] = [];
  $("p, li").each((_, element) => {
    if ($(element).find("p, li").length) return;
    const passage = clean($(element).text());
    if (passage.length >= 35 && passage.length <= 1200 && CANCEL.test(passage) && PLAN.test(passage)) passages.push(passage);
  });
  // Keep one intact ordered sequence and its nearest section heading. Do not
  // merge device-specific / billing-provider-specific flows into invented steps.
  let steps: string[] = [];
  let heading = "";
  $("ol").each((_, element) => {
    if (steps.length) return;
    let previousHeading = "";
    $("h1,h2,h3,h4,ol").each((_, node) => {
      if (node === element) return false;
      if (node.type === "tag" && /^h[1-4]$/.test(node.name)) previousHeading = clean($(node).text());
    });
    const items = $(element).children("li").map((_, li) => clean($(li).text())).get();
    const sequence = items.join(" ");
    if (items.length >= 2 && items.length <= 12 && items.every((item) => item.length > 2 && item.length <= 900) &&
        CANCEL.test(previousHeading + " " + sequence) && PLAN.test(title + " " + previousHeading + " " + sequence) &&
        /\b(?:select|click|tap|open|sign in|log in|go to|choose|visit)\b/i.test(sequence)) {
      steps = items;
      heading = previousHeading || title;
    }
  });
  // A marketing claim alone ("cancel any time") is not a cancellation route.
  const excerpt = passages.find((passage) => /\b(?:account|settings|select|click|tap|contact|email|billing|notice|renewal|manage|cancel(?:lation)? fee)\b/i.test(passage)) ?? "";
  return { title, excerpt, steps: blocked ? [] : steps, heading, links, accounts, blocked };
}

export async function discoverCancellation(input: string, reader: PublicPageReader = readPublicPage, signal?: AbortSignal): Promise<PolicyInspection> {
  const inputUrl = publicUrl(input);
  // Account links and arbitrary paths start at the public homepage. No account
  // cookies, form values, query strings, or browser credentials are collected.
  const entry = isReadablePage(inputUrl) ? inputUrl : new URL(inputUrl.origin);
  const deadline = AbortSignal.any([AbortSignal.timeout(24_000), ...(signal ? [signal] : [])]);
  const pages: NonNullable<PolicyInspection["discovery"]>["pages"] = [];
  const queue: (Link & { depth: number })[] = [{ url: entry.href, label: entry.hostname, score: 200, depth: 0 }];
  if (entry.pathname !== "/") queue.push({ url: entry.origin + "/", label: entry.hostname, score: 0, depth: 0 });
  const seen = new Set<string>();
  const discovered = new Map<string, Link>();
  const findings: { page: Extracted; url: string }[] = [];
  while (queue.length && pages.length < MAX_PAGES && !deadline.aborted) {
    queue.sort((a, b) => b.score - a.score);
    const next = queue.shift()!;
    if (seen.has(next.url)) continue;
    seen.add(next.url);
    try {
      const response = await reader(next.url, deadline);
      const finalUrl = publicUrl(response.url);
      if (!sameSite(entry.href, finalUrl.href) || !isReadablePage(finalUrl)) throw new Error("Unsafe redirect");
      const page = extractCancellationPage(response.html, finalUrl.href, entry.href);
      pages.push({ url: finalUrl.href, title: page.title, status: page.blocked ? "unavailable" : "read" });
      seen.add(finalUrl.href);
      if (page.blocked) continue;
      if (page.steps.length || page.excerpt) findings.push({ page, url: finalUrl.href });
      for (const link of page.links) {
        discovered.set(link.url, link);
        if (next.depth < 3 && !seen.has(link.url) && !queue.some((item) => item.url === link.url)) queue.push({ ...link, depth: next.depth + 1 });
      }
      // Once an intact sequence has been found, further crawling is unnecessary.
      if (page.steps.length) break;
    } catch {
      pages.push({ url: next.url, title: next.label, status: "unavailable" });
    }
  }
  findings.sort((a, b) => (Number(!!b.page.steps.length) - Number(!!a.page.steps.length)) ||
    (Number(CANCEL.test(b.page.title)) - Number(CANCEL.test(a.page.title))));
  const best = findings[0];
  const readCount = pages.filter((page) => page.status === "read").length;
  const status = best ? "found" : readCount ? "not_found" : "unavailable";
  const checkedAt = new Date().toISOString();
  return {
    merchant: entry.hostname.replace(/^www\./, ""), title: best ? "Cancellation guidance found" : status === "not_found" ? "No clear cancellation route found" : "This website could not be read",
    mode: readCount ? "live" : "unavailable", checkedAt: readCount ? checkedAt : null, region: "General help guidance",
    summary: best ? "These passages come from the website’s public pages. Check that the instructions match your plan and billing provider."
      : status === "not_found" ? "The public pages checked did not establish how to cancel. Try pasting the exact help article, or open the website and check its account or support section."
      : "The site may require sign-in, JavaScript, or browser verification. Open it yourself, or paste a public help-article link to try again.",
    eligibility: "conditional", billingDetails: "unknown", renewalDate: null, cancellationDeadline: null, fees: "unknown",
    accessAfterCancellation: "Before confirming on the provider’s website, check any fee, remaining commitment and access end date. Cancellation is not verified by this lookup.",
    steps: best?.page.steps ?? [],
    notices: [
      "Public pages only. Your account, payment dates and cancellation status have not been inspected.",
      "Extracted website text, not AI interpretation. Instructions may vary by country, device and billing provider.",
      "Query strings and fragments are removed. Account links start the search at the public homepage.",
    ],
    sources: findings.slice(0, 3).map(({ page, url }) => ({ title: page.title, url, excerpt: page.excerpt || page.steps.join(" ").slice(0, 800), mode: "live", checkedAt })),
    diagnostics: { fetched: readCount > 0 },
    discovery: {
      status, website: entry.origin, pages, stepHeading: best?.page.heading,
      stepsSourceUrl: best?.page.steps.length ? best.url : undefined,
      accountUrl: best?.page.accounts.sort((a, b) => b.score - a.score)[0]?.url,
      supportLinks: [...discovered.values()].filter((link) => !findings.some((finding) => finding.url === link.url)).sort((a, b) => b.score - a.score).slice(0, 3),
      limited: pages.length >= MAX_PAGES || deadline.aborted,
    },
  };
}
