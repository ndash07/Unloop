import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { freshDemoAccount, type DemoAction, type DemoRecord } from "./demo-account.ts";

/** This database contains only fictional FlowMusic accounts identified by a demo cookie. */
export function openDemoStore(filename: string) {
  mkdirSync(dirname(filename), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(filename);
  try {
    db.exec(`
      PRAGMA busy_timeout = 5000;
      CREATE TABLE IF NOT EXISTS demo_accounts (
        owner_key TEXT PRIMARY KEY NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('active','cancelled')),
        renewal_date TEXT NOT NULL,
        access_until TEXT,
        confirmation_id TEXT,
        cancelled_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      ) STRICT;
    `);
    const ensure = db.prepare(`
      INSERT INTO demo_accounts (owner_key, status, renewal_date, created_at, updated_at)
      VALUES (?, 'active', ?, ?, ?) ON CONFLICT (owner_key) DO NOTHING
    `);
    const cancel = db.prepare(`
      UPDATE demo_accounts
      SET status = 'cancelled', access_until = renewal_date, confirmation_id = ?,
          cancelled_at = ?, updated_at = ?
      WHERE owner_key = ? AND status = 'active'
    `);
    const reset = db.prepare(`
      UPDATE demo_accounts
      SET status = 'active', renewal_date = ?, access_until = NULL, confirmation_id = NULL,
          cancelled_at = NULL, updated_at = ?
      WHERE owner_key = ?
    `);
    const read = db.prepare(`
      SELECT status, renewal_date AS renewalDate, access_until AS accessUntil,
             confirmation_id AS confirmationId, cancelled_at AS cancelledAt
      FROM demo_accounts WHERE owner_key = ?
    `);
    return {
      account(ownerKey: string, action?: DemoAction, now = new Date()): DemoRecord {
        const { renewalDate } = freshDemoAccount(now);
        const timestamp = now.toISOString();
        db.exec("BEGIN IMMEDIATE");
        try {
          ensure.run(ownerKey, renewalDate, timestamp, timestamp);
          if (action?.action === "cancel") {
            const confirmationId = `DEMO-${randomUUID().slice(0, 8).toUpperCase()}`;
            cancel.run(confirmationId, timestamp, timestamp, ownerKey);
          } else if (action?.action === "reset") {
            reset.run(renewalDate, timestamp, ownerKey);
          }
          const row = read.get(ownerKey);
          if (!row) throw new Error("The sample account state could not be verified.");
          db.exec("COMMIT");
          // The SELECT aliases and column constraints above define the public record shape.
          return row as DemoRecord;
        } catch (error) {
          db.exec("ROLLBACK");
          throw error;
        }
      },
      close() { db.close(); },
    };
  } catch (error) {
    db.close();
    throw error;
  }
}

let defaultStore: ReturnType<typeof openDemoStore> | undefined;

export function getDemoStore() {
  return defaultStore ??= openDemoStore(join(process.cwd(), ".unloop-demo", "accounts.sqlite"));
}
