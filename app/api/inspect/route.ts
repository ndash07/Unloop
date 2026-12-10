import { inspectPolicy, SUPPORTED_SERVICES, UnsupportedPolicyError } from "@/lib/policy";

export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  const headers = { "Cache-Control": "no-store" };
  const contentLength = Number(request.headers.get("content-length"));
  if (contentLength > 4096) {
    return Response.json({ error: "Enter a service name or a short website URL." }, { status: 413, headers });
  }
  let body: unknown;
  try {
    const rawBody = await request.text();
    if (rawBody.length > 4096) return Response.json({ error: "Enter a service name or a short website URL." }, { status: 413, headers });
    body = JSON.parse(rawBody);
  } catch {
    return Response.json({ error: "Send a JSON object containing a website URL." }, { status: 400, headers });
  }
  if (typeof body !== "object" || body === null || !("url" in body) || typeof body.url !== "string") {
    return Response.json({ error: "Enter a website URL or service name.", supported: SUPPORTED_SERVICES }, { status: 400, headers });
  }
  try {
    return Response.json(await inspectPolicy(body.url), { headers });
  } catch (error) {
    if (error instanceof UnsupportedPolicyError) {
      return Response.json({ error: error.message, supported: SUPPORTED_SERVICES }, { status: 400, headers });
    }
    return Response.json({ error: "The inspection could not be completed. Please try again." }, { status: 500, headers });
  }
}
