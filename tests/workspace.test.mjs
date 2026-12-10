import assert from "node:assert/strict";
import test from "node:test";
import { evidenceFileFields, MAX_FILE_BYTES, subscriptionFields } from "../lib/supabase/validation.ts";

const subscription = {
  merchant: " Example ", plan_name: " Annual plan ", amount: null, currency: "gbp",
  billing_interval: "monthly", commitment: "12 months", next_payment: null, cancellation_deadline: "",
  notes: "", status: "active", evidence_type: "user_entered",
};

test("unknown amounts and dates stay unknown, independently of frequency and commitment", () => {
  const fields = subscriptionFields({ ...subscription, owner_id: "spoofed", id: "existing" });
  assert.equal(fields.merchant, "Example");
  assert.equal(fields.plan_name, "Annual plan");
  assert.equal(fields.currency, "GBP");
  assert.equal(fields.amount, null);
  assert.equal(fields.next_payment, null);
  assert.equal(fields.cancellation_deadline, null);
  assert.equal(fields.billing_interval, "monthly");
  assert.equal(fields.commitment, "12 months");
  assert.equal("owner_id" in fields, false);
  assert.equal("id" in fields, false);
});

test("billing dates keep calendar days, including leap days, and reject impossible dates", () => {
  const fields = subscriptionFields({ ...subscription, next_payment: "2028-02-29", cancellation_deadline: "2028-02-20" });
  assert.equal(fields.next_payment, "2028-02-29");
  assert.equal(fields.cancellation_deadline, "2028-02-20");
  for (const date of ["2027-02-29", "2026-06-31", "0000-01-01", "2026-12-10T10:00:00Z"]) {
    assert.throws(() => subscriptionFields({ ...subscription, next_payment: date }), /valid date/);
  }
});

test("stored amounts fit the two-decimal schema and zero remains an explicit price", () => {
  for (const amount of [0, 0.29, 19.99, 9999999999.99]) {
    assert.equal(subscriptionFields({ ...subscription, amount }).amount, amount);
  }
  for (const amount of [-1, 0.001, Infinity, NaN, 1e10]) {
    assert.throws(() => subscriptionFields({ ...subscription, amount }), /amount/);
  }
  assert.throws(() => subscriptionFields({ ...subscription, currency: "£" }), /currency/);
});

test("file validation uses a fixed storage extension and enforces upload boundaries", () => {
  const file = { name: " April receipt (copy).PDF ", type: "application/pdf", size: MAX_FILE_BYTES };
  assert.deepEqual(evidenceFileFields(file), {
    name: "April receipt (copy).PDF", mime_type: "application/pdf", size_bytes: MAX_FILE_BYTES, extension: "pdf",
  });
  for (const type of ["image/svg+xml", "text/html", "application/javascript", ""]) {
    assert.throws(() => evidenceFileFields({ ...file, type }), /Choose a PDF/);
  }
  for (const size of [0, MAX_FILE_BYTES + 1]) {
    assert.throws(() => evidenceFileFields({ ...file, size }), /20 MiB/);
  }
  for (const name of ["a/b.pdf", "..\\b.pdf", "x\u0000y.pdf"]) {
    assert.throws(() => evidenceFileFields({ ...file, name }), /filename/);
  }
});
