import { getDemoStore } from "@/lib/demo-store";
import {
  createDemoSession,
  demoSessionCookie,
  isSameOriginRequest,
  parseDemoAction,
  publicDemoAccount,
  sessionFromCookie,
} from "@/lib/demo-account";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_REQUEST_BYTES = 2048;

function hostedFixtureUnavailable() {
  return Response.json({ error: "The fictional SQLite cancellation fixture is local-only. The hosted dashboard sample workspace and website inspector remain available." }, { status: 503, headers: { "Cache-Control": "no-store" } });
}

function responseHeaders(cookie?: string): Headers {
  const headers = new Headers({
    "Cache-Control": "no-store, private",
    "Vary": "Cookie",
  });
  if (cookie) headers.set("Set-Cookie", cookie);
  return headers;
}

function identify(request: Request) {
  const previous = sessionFromCookie(request.headers.get("cookie"));
  const session = previous ?? createDemoSession();
  return {
    ownerKey: `session:${session}`,
    cookie: previous ? undefined : demoSessionCookie(session, request.url),
  };
}

async function readSmallJson(request: Request): Promise<unknown> {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    throw new Error("Send the demo action as JSON.");
  }
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_REQUEST_BYTES) throw new Error("The demo request is too large.");
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Choose a supported demo action.");
  let totalBytes = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    totalBytes += chunk.value.byteLength;
    if (totalBytes > MAX_REQUEST_BYTES) {
      await reader.cancel();
      throw new Error("The demo request is too large.");
    }
    chunks.push(chunk.value);
  }
  const body = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder().decode(body));
  } catch {
    throw new Error("Send a valid JSON demo action.");
  }
}

export async function GET(request: Request) {
  if (process.env.VERCEL) return hostedFixtureUnavailable();
  const { ownerKey, cookie } = identify(request);
  try {
    const account = getDemoStore().account(ownerKey);
    return Response.json(publicDemoAccount(account), { headers: responseHeaders(cookie) });
  } catch (error) {
    console.error("Demo account read failed", error instanceof Error ? error.message : "unknown");
    return Response.json(
      { error: "The sample account is temporarily unavailable. Please try again." },
      { status: 503, headers: responseHeaders(cookie) },
    );
  }
}

export async function POST(request: Request) {
  if (process.env.VERCEL) return hostedFixtureUnavailable();
  if (!isSameOriginRequest(request)) {
    return Response.json(
      { error: "Open Unloop to change the sample subscription." },
      { status: 403, headers: responseHeaders() },
    );
  }
  let action;
  try {
    action = parseDemoAction(await readSmallJson(request));
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Choose a supported demo action." },
      { status: 400, headers: responseHeaders() },
    );
  }
  const { ownerKey, cookie } = identify(request);
  try {
    const verified = getDemoStore().account(ownerKey, action);
    return Response.json(publicDemoAccount(verified), { headers: responseHeaders(cookie) });
  } catch (error) {
    console.error("Demo account update failed", error instanceof Error ? error.message : "unknown");
    return Response.json(
      { error: "The sample cancellation could not be verified. Please refresh and try again." },
      { status: 503, headers: responseHeaders(cookie) },
    );
  }
}
