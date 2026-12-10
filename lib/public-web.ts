import { lookup } from "node:dns/promises";
import { request } from "node:https";
import ipaddr from "ipaddr.js";
import { getDomain } from "tldts";

export class WebsiteInputError extends Error {}

/** Only public HTTPS names. Queries/fragments may contain private account tokens. */
export function publicUrl(input: string, base?: string): URL {
  let url: URL;
  try {
    const value = input.trim();
    if (!value || value.length > 2048 || /[\s\\]/.test(value)) throw new Error();
    url = new URL(base ? value : value.includes("://") ? value : `https://${value}`, base);
    if (url.protocol !== "https:" || url.username || url.password || url.port ||
        !/^[a-z0-9.-]+$/i.test(url.hostname) || url.hostname.endsWith(".") ||
        ipaddr.isValid(url.hostname) || !getDomain(url.hostname, { allowPrivateDomains: true }) ||
        /(?:^|\.)(?:localhost|local|internal|test|invalid|example|onion)$/.test(url.hostname)) throw new Error();
  } catch {
    throw new WebsiteInputError("Enter a public HTTPS website, such as example.com. Local addresses, credentials and custom ports are not supported.");
  }
  url.search = "";
  url.hash = "";
  return url;
}

export function sameSite(a: string, b: string): boolean {
  return getDomain(new URL(a).hostname, { allowPrivateDomains: true }) ===
    getDomain(new URL(b).hostname, { allowPrivateDomains: true });
}

export function isPublicAddress(address: string): boolean {
  try {
    const parsed = ipaddr.parse(address);
    // Mapped IPv4, transition networks, private, loopback and reserved ranges fail closed.
    return parsed.range() === "unicast";
  } catch { return false; }
}

const MUTATION = /(?:^|[/_.-])(?:logout|signout|delete|unsubscribe|confirm|terminate|checkout|purchase|activate|deactivate)(?:$|[/_.-])/i;
const PUBLIC_PATH = /(?:^|\/)(?:help|support|hc|articles?|guides?|faq|faqs|legal|policies|policy|terms|cancellation-policy|refund-policy)(?:\/|$|[._-])/i;
const HELP_HOST = /^(?:help|support|faq|docs)\./i;

export function isReadablePage(url: URL): boolean {
  let path: string;
  try { path = decodeURIComponent(url.pathname); } catch { return false; }
  if (MUTATION.test(path) || /\.(?:pdf|zip|png|jpe?g|mp4|exe)$/i.test(path)) return false;
  if (/^\/(?:api|auth|user|users|login|signin|cancel)(?:\/|$)/i.test(path)) return false;
  if (!HELP_HOST.test(url.hostname) && /^\/(?:account|accounts|settings|billing|subscription|subscriptions)(?:\/|$)/i.test(path)) return false;
  return path === "/" || PUBLIC_PATH.test(path) || HELP_HOST.test(url.hostname);
}

export function isAccountDestination(url: URL): boolean {
  if (HELP_HOST.test(url.hostname)) return false;
  if (MUTATION.test(url.pathname) || /cancel|token|reset|verify|callback/i.test(url.pathname)) return false;
  return /^\/(?:account|accounts|settings|billing|login|signin|plans)(?:\/(?:billing|subscriptions|plans|membership|manage))?\/?$/i.test(url.pathname);
}

export type PublicPage = { url: string; html: string };
export type PublicPageReader = (url: string, signal: AbortSignal) => Promise<PublicPage>;
type AddressLookup = (hostname: string) => Promise<{ address: string; family: number }[]>;

export async function resolvePublicAddresses(hostname: string, resolver: AddressLookup = (host) => lookup(host, { all: true, verbatim: true })) {
  const addresses = await resolver(hostname);
  if (!addresses.length || addresses.some(({ address }) => !isPublicAddress(address))) {
    throw new Error("This website does not resolve exclusively to public internet addresses.");
  }
  return addresses;
}

/** DNS validation is also the socket lookup: no second resolution / rebinding window. */
function readOnce(url: URL, signal: AbortSignal): Promise<{ status: number; location?: string; html: string }> {
  return new Promise((resolve, reject) => {
    const req = request(url, {
      method: "GET", agent: false, signal, maxHeaderSize: 16_384,
      headers: { Accept: "text/html,application/xhtml+xml", "Accept-Encoding": "identity", "Accept-Language": "en-GB,en;q=0.9", "User-Agent": "Unloop/0.2 (public cancellation guidance)" },
      lookup(hostname, options, callback) {
        resolvePublicAddresses(hostname).then((addresses) => {
          if (signal.aborted) { callback(new Error("Lookup stopped"), "", 4); return; }
          const address = addresses.find((entry) => entry.family === 4) ?? addresses[0];
          if (options.all) callback(null, [address]);
          else callback(null, address.address, address.family);
        }, () => callback(new Error("The website address could not be safely resolved."), "", 4));
      },
    }, (response) => {
      const status = response.statusCode ?? 0;
      if (status >= 300 && status < 400) {
        response.destroy();
        resolve({ status, location: response.headers.location, html: "" });
        return;
      }
      if (status !== 200 || !/^(?:text\/html|application\/xhtml\+xml)(?:;|$)/i.test(response.headers["content-type"] ?? "") ||
          (response.headers["content-encoding"] && response.headers["content-encoding"] !== "identity") ||
          Number(response.headers["content-length"]) > 1_500_000) {
        response.destroy();
        reject(new Error("The website did not return a readable public page."));
        return;
      }
      const chunks: Buffer[] = [];
      let bytes = 0;
      response.on("data", (chunk: Buffer) => {
        bytes += chunk.length;
        if (bytes > 1_500_000) {
          response.destroy(new Error("The page is too large to inspect."));
        } else chunks.push(chunk);
      });
      response.on("error", reject);
      response.on("end", () => resolve({ status, html: Buffer.concat(chunks).toString("utf8") }));
    });
    req.on("error", reject);
    req.end();
  });
}

export async function readPublicPage(rawUrl: string, signal: AbortSignal): Promise<PublicPage> {
  let url = publicUrl(rawUrl);
  const requestSignal = AbortSignal.any([signal, AbortSignal.timeout(6500)]);
  for (let redirects = 0; redirects <= 3; redirects++) {
    if (!isReadablePage(url)) throw new Error("This page requires account access or is not a public help page.");
    const response = await readOnce(url, requestSignal);
    if ([301, 302, 303, 307, 308].includes(response.status) && response.location) {
      const next = publicUrl(response.location, url.href);
      // Redirects never expand to an unrelated site or forward query credentials.
      if (!sameSite(url.href, next.href) || new URL(response.location, url).search) throw new Error("The page redirected outside the public website.");
      url = next;
      continue;
    }
    if (response.status !== 200) throw new Error("The page could not be read.");
    return { url: url.href, html: response.html };
  }
  throw new Error("The page redirected too many times.");
}
