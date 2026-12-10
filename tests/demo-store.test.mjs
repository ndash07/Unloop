import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { promisify } from "node:util";
import { openDemoStore } from "../lib/demo-store.ts";

const execute = promisify(execFile);
const moduleUrl = new URL("../lib/demo-store.ts", import.meta.url).href;
const cancel = { action: "cancel", confirmed: true };

function temporaryDirectory(t) {
  const dir = mkdtempSync(join(tmpdir(), "unloop-sample-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test("importing the module does not create a demo database", async (t) => {
  const dir = temporaryDirectory(t);
  await execute(process.execPath, [
    "--experimental-strip-types", "--input-type=module", "--eval",
    "await import(process.argv[1]);", moduleUrl,
  ], { cwd: dir });
  assert.equal(existsSync(join(dir, ".unloop-demo")), false);
});

test("cancellation survives reopening and repeated requests keep their original confirmation", (t) => {
  const file = join(temporaryDirectory(t), "accounts.sqlite");
  const first = openDemoStore(file);
  let saved;
  try {
    const active = first.account("session:alice", undefined, new Date("2026-12-30T08:00:00Z"));
    assert.equal(active.renewalDate, "2027-01-02");
    saved = first.account("session:alice", cancel, new Date("2026-12-31T08:00:00Z"));
    assert.equal(saved.status, "cancelled");
    assert.equal(saved.accessUntil, active.renewalDate);
    assert.equal(saved.cancelledAt, "2026-12-31T08:00:00.000Z");
    assert.match(saved.confirmationId, /^DEMO-[A-F0-9]{8}$/);
  } finally {
    first.close();
  }
  const reopened = openDemoStore(file);
  try {
    assert.deepEqual(reopened.account("session:alice"), saved);
    assert.deepEqual(reopened.account("session:alice", cancel, new Date("2027-01-01T01:00:00Z")), saved);
    const reset = reopened.account("session:alice", { action: "reset" }, new Date("2027-02-01T08:00:00Z"));
    assert.deepEqual({ ...reset }, {
      status: "active", renewalDate: "2027-02-04", accessUntil: null, confirmationId: null, cancelledAt: null,
    });
    assert.deepEqual(reopened.account("session:alice"), reset);
  } finally {
    reopened.close();
  }
});

test("concurrent clients share one cancellation per owner and resetting one owner leaves another intact", async (t) => {
  const file = join(temporaryDirectory(t), "accounts.sqlite");
  const script = `
    const { openDemoStore } = await import(process.argv[1]);
    const store = openDemoStore(process.argv[2]);
    try {
      const row = store.account(process.argv[3], { action: "cancel", confirmed: true });
      process.stdout.write(JSON.stringify(row));
    } finally {
      store.close();
    }
  `;
  const owners = ["session:alice", "session:bob", "session:alice", "session:bob"];
  const rows = await Promise.all(owners.map(async (owner) => {
    const { stdout } = await execute(process.execPath, [
      "--experimental-strip-types", "--input-type=module", "--eval", script, moduleUrl, file, owner,
    ]);
    return JSON.parse(stdout);
  }));
  assert.equal(rows[0].status, "cancelled");
  assert.equal(rows[1].status, "cancelled");
  assert.deepEqual(rows[0], rows[2]);
  assert.deepEqual(rows[1], rows[3]);
  const store = openDemoStore(file);
  try {
    assert.equal(store.account("session:alice", { action: "reset" }).status, "active");
    assert.deepEqual({ ...store.account("session:bob") }, rows[1]);
    assert.equal(store.account("session:charlie").status, "active");
  } finally {
    store.close();
  }
});
