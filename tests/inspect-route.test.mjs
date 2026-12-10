import test from "node:test";
import assert from "node:assert/strict";
import { POST } from "../app/api/inspect/route.ts";

test("browser origin uses the incoming authority when Next rewrites the internal URL", async () => {
  const response = await POST(new Request("http://localhost:5173/api/inspect", {
    method: "POST", headers: {host: "127.0.0.1:5173", origin: "http://127.0.0.1:5173", "sec-fetch-site": "same-origin"}, body: JSON.stringify({url:"https://localhost"}),
  }));
  assert.equal(response.status, 400); // Accepted origin, rejected unsafe target.
  assert.match((await response.json()).error, /public HTTPS/);
});

test("cross-site requests and forged forwarded hosts are rejected", async () => {
  for (const headers of [
    {origin:"https://evil.com", host:"127.0.0.1:5173", "x-forwarded-host":"evil.com"},
    {origin:"http://127.0.0.1:5173", "sec-fetch-site":"cross-site"},
  ]) {
    const response = await POST(new Request("http://127.0.0.1:5173/api/inspect", {method:"POST", headers, body:JSON.stringify({url:"Adobe"})}));
    assert.equal(response.status, 403);
  }
});

test("malformed and oversized requests fail before network access", async () => {
  for (const [body, status] of [["not json",400], [JSON.stringify({url:23}),400], ["x".repeat(4097),413]]) {
    const response = await POST(new Request("http://127.0.0.1:5173/api/inspect", {method:"POST", body}));
    assert.equal(response.status, status);
  }
});
