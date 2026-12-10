"use client";
import { useState, type FormEvent } from "react";
import { Pencil, Search, Trash2 } from "lucide-react";
import type {
  BillingInterval,
  Subscription,
  SubscriptionInput,
} from "@/lib/workspace-types";
import {
  dateLabel,
  errorText,
  intervalLabels,
  MerchantIcon,
  Modal,
  money,
  sourceLabel,
} from "./common";
import { SubscriptionRows } from "./overview";

export function Subscriptions({
  items,
  open,
}: {
  items: Subscription[];
  open: (item: Subscription) => void;
}) {
  const [query, setQuery] = useState("");
  const shown = items.filter((i) =>
    (i.merchant + " " + i.plan_name)
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  return (
    <section className="panel records-panel">
      <div className="list-toolbar">
        <h2>
          All subscriptions <span className="count">{items.length}</span>
        </h2>
        <label className="search">
          <Search size={17} />
          <input
            aria-label="Search subscriptions"
            placeholder="Search subscriptions"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>
      {query && !shown.length ? (
        <p className="empty">No subscriptions match your search.</p>
      ) : (
        <SubscriptionRows items={shown} onOpen={open} />
      )}
    </section>
  );
}

export function Detail({
  item,
  edit,
  remove,
  close,
  sample,
}: {
  item: Subscription;
  edit: () => void;
  remove: () => Promise<void>;
  close: () => void;
  sample: boolean;
}) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function erase() {
    setBusy(true);
    try {
      await remove();
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }
  return (
    <Modal
      title="Subscription details"
      onClose={() => {
        if (!busy) close();
      }}
    >
      <div className="detail-merchant">
        <MerchantIcon item={item} />
        <div>
          <h3>{item.merchant}</h3>
          <p>{item.plan_name || "Plan name unknown"}</p>
        </div>
        <span className="tag">{sourceLabel(item)}</span>
      </div>
      <dl className="facts">
        {[
          ["Payment amount", money(item.amount, item.currency)],
          ["Billing interval", intervalLabels[item.billing_interval]],
          ["Commitment", item.commitment || "Unknown"],
          [
            "Tracking status",
            item.status === "active" ? "Active" : "Marked cancelled",
          ],
          ["Next payment", dateLabel(item.next_payment)],
          ["Cancellation deadline", dateLabel(item.cancellation_deadline)],
        ].map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {item.notes && (
        <div className="notes">
          <h3>Notes</h3>
          <p>{item.notes}</p>
        </div>
      )}
      {sample && (
        <p className="helper">
          Changes in this sample workspace last until you refresh.
        </p>
      )}
      {confirm ? (
        <div className="confirm-box">
          <strong>Remove {item.merchant} from this workspace?</strong>
          <p>Your plan with the provider will continue.</p>
          <div className="actions">
            <button
              className="btn secondary"
              disabled={busy}
              onClick={() => setConfirm(false)}
            >
              Keep record
            </button>
            <button className="btn danger" disabled={busy} onClick={erase}>
              {busy ? "Removing…" : "Remove record"}
            </button>
          </div>
        </div>
      ) : (
        <div className="dialog-actions">
          <button className="btn plain-danger" onClick={() => setConfirm(true)}>
            <Trash2 size={16} />
            Remove
          </button>
          <button className="btn primary" onClick={edit}>
            <Pencil size={16} />
            Edit subscription
          </button>
        </div>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </Modal>
  );
}

export function SubscriptionForm({
  initial,
  save,
  close,
  sample,
}: {
  initial?: Subscription;
  save: (input: SubscriptionInput) => Promise<void>;
  close: () => void;
  sample: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const val = (key: string) => String(form.get(key) ?? "").trim();
    if (!val("merchant")) {
      setError("Enter a provider name.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await save({
        id: initial?.id,
        merchant: val("merchant"),
        plan_name: val("plan_name"),
        amount: val("amount") ? Number(val("amount")) : null,
        currency: val("currency").toUpperCase(),
        billing_interval: val("billing_interval") as BillingInterval,
        commitment: val("commitment"),
        next_payment: val("next_payment") || null,
        cancellation_deadline: val("cancellation_deadline") || null,
        notes: val("notes"),
        status: val("status") === "cancelled" ? "cancelled" : "active",
        evidence_type: "user_entered",
      });
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }
  return (
    <Modal
      title={initial ? "Edit subscription" : "Add subscription"}
      onClose={() => {
        if (!busy) close();
      }}
    >
      <p className="helper form-intro">
        {sample
          ? "Sample workspace. Changes last until you refresh."
          : "Enter the details shown on your bill or in your provider account."}{" "}
        Leave unknown details blank.
      </p>
      <form onSubmit={submit} className="form">
        <div className="form-grid">
          <label>
            Provider <span className="required">(required)</span>
            <input
              name="merchant"
              required
              maxLength={150}
              defaultValue={initial?.merchant}
              placeholder="e.g. Adobe"
            />
          </label>
          <label>
            Plan name
            <input
              name="plan_name"
              maxLength={150}
              defaultValue={initial?.plan_name}
              placeholder="e.g. Individual plan"
            />
          </label>
          <label>
            Payment amount
            <input
              name="amount"
              type="number"
              step="0.01"
              min="0"
              max="9999999999.99"
              defaultValue={initial?.amount ?? ""}
              placeholder="Unknown"
            />
          </label>
          <label>
            Currency code
            <input
              name="currency"
              required
              defaultValue={initial?.currency ?? "GBP"}
              minLength={3}
              maxLength={3}
              pattern="[a-zA-Z]{3}"
              title="Three-letter currency code"
            />
          </label>
          <label>
            Billing interval
            <select
              name="billing_interval"
              defaultValue={initial?.billing_interval ?? "other"}
            >
              {Object.entries(intervalLabels).map(([value, text]) => (
                <option key={value} value={value}>
                  {text}
                </option>
              ))}
            </select>
          </label>
          <label>
            Commitment
            <input
              name="commitment"
              maxLength={500}
              defaultValue={initial?.commitment}
              placeholder="e.g. Annual commitment"
            />
          </label>
          <label>
            Next payment
            <input
              type="date"
              name="next_payment"
              defaultValue={initial?.next_payment ?? ""}
            />
          </label>
          <label>
            Cancellation deadline
            <input
              type="date"
              name="cancellation_deadline"
              defaultValue={initial?.cancellation_deadline ?? ""}
            />
          </label>
          <label className="wide">
            Notes
            <textarea
              name="notes"
              rows={2}
              maxLength={4000}
              defaultValue={initial?.notes}
              placeholder="What did the provider tell you?"
            />
          </label>
          {initial && (
            <label>
              Tracking status
              <select name="status" defaultValue={initial.status}>
                <option value="active">Active</option>
                <option value="cancelled">Marked cancelled</option>
              </select>
            </label>
          )}
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="dialog-actions">
          <button
            type="button"
            className="btn secondary"
            disabled={busy}
            onClick={close}
          >
            Close
          </button>
          <button className="btn primary" disabled={busy}>
            {busy ? "Saving…" : "Save subscription"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
