import { inspectWebsite } from "../../../lib/website-inspection.ts";
import { WebsiteInputError } from "../../../lib/public-web.ts";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;
let activeRequests = 0;

export async function POST(request: Request): Promise<Response> {
  const headers = { "Cache-Control": "no-store" };
  // Next may reconstruct request.url with its internal localhost hostname.
  // The incoming Host is the browser-facing authority; do not trust arbitrary
  // X-Forwarded-Host values for this browser request check.
  const target = new URL(request.url);
  const host = request.headers.get("host");
  if (host) target.host = host;
  if (request.headers.get("sec-fetch-site") === "cross-site" ||
      (request.headers.get("origin") && request.headers.get("origin") !== target.origin)) {
    return Response.json({ error: "Start the lookup from Unloop." }, { status: 403, headers });
  }
  const contentLength = Number(request.headers.get("content-length"));
  if (contentLength > 4096) {
    return Response.json({ error: "Enter a service name or a short website URL." }, { status: 413, headers });
  }
  let body: unknown;
  try {
    const reader = request.body?.getReader();
    if (!reader) throw new Error("Missing request");
    const chunks: Uint8Array[] = [];
    let size = 0;
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 4096) return Response.json({ error: "Enter a short website URL." }, { status: 413, headers });
        chunks.push(value);
      }
    } finally { await reader.cancel().catch(() => undefined); reader.releaseLock(); }
    const rawBody = Buffer.concat(chunks).toString("utf8");
    body = JSON.parse(rawBody);
  } catch {
    return Response.json({ error: "Send a JSON object containing a website URL." }, { status: 400, headers });
  }
  if (typeof body !== "object" || body === null || !("url" in body) || typeof body.url !== "string") {
    return Response.json({ error: "Enter a website URL or service name." }, { status: 400, headers });
  }
  if (activeRequests >= 3) return Response.json({ error: "Other lookups are running. Please try again shortly." }, { status: 429, headers });
  activeRequests++;
  try {
    return Response.json(await inspectWebsite(body.url, { signal: request.signal }), { headers });
  } catch (error) {
    if (error instanceof WebsiteInputError) {
      return Response.json({ error: error.message }, { status: 400, headers });
    }
    return Response.json({ error: "The inspection could not be completed. Please try again." }, { status: 500, headers });
  } finally { activeRequests--; }
}
