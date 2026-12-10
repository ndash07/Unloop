"use client";
import { useEffect, useId, useRef } from "react";
import type { ReactNode } from "react";
import { AudioLines, Layers3, Orbit, X } from "lucide-react";
import type { BillingInterval, Subscription } from "@/lib/workspace-types";

export const intervalLabels: Record<BillingInterval, string> = {
  monthly: "Monthly",
  yearly: "Yearly",
  weekly: "Weekly",
  other: "Other / unknown",
};

export function shiftDate(iso: string, days: number) {
  const date = new Date(iso + "T12:00:00Z");
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
export function dateLabel(
  iso: string | null,
  options: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    year: "numeric",
  },
) {
  if (!iso) return "Unknown";
  return new Intl.DateTimeFormat("en-GB", {
    ...options,
    timeZone: "UTC",
  }).format(new Date(iso.length === 10 ? iso + "T12:00:00Z" : iso));
}
export function money(amount: number | null, currency: string) {
  if (amount === null) return "Unknown";
  try {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency,
    }).format(amount);
  } catch {
    return amount.toFixed(2) + " " + currency;
  }
}
export function errorText(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Try again.";
}
export function sampleSubscriptions(today: string): Subscription[] {
  const common = {
    owner_id: "sample",
    currency: "GBP",
    billing_interval: "monthly" as const,
    status: "active" as const,
    evidence_type: "user_entered" as const,
    created_at: today + "T12:00:00Z",
    notes: "",
  };
  return [
    {
      ...common,
      id: "sample-flow",
      merchant: "FlowMusic",
      plan_name: "Individual plan",
      amount: 10.99,
      next_payment: shiftDate(today, 3),
      commitment: "Rolling monthly",
      cancellation_deadline: null,
    },
    {
      ...common,
      id: "sample-orbit",
      merchant: "Orbit Studio",
      plan_name: "Studio Pro",
      amount: 24,
      next_payment: shiftDate(today, 21),
      commitment: "Annual commitment",
      cancellation_deadline: shiftDate(today, 6),
    },
    {
      ...common,
      id: "sample-paper",
      merchant: "Paperlane",
      plan_name: "Personal annual",
      amount: 72,
      billing_interval: "yearly",
      next_payment: shiftDate(today, 12),
      commitment: "Annual commitment",
      cancellation_deadline: null,
    },
  ];
}
export function MerchantIcon({ item }: { item: Subscription }) {
  const name = item.merchant.toLowerCase();
  if (name === "flowmusic")
    return (
      <span className="merchant-icon flow">
        <AudioLines aria-hidden="true" />
      </span>
    );
  if (name === "orbit studio")
    return (
      <span className="merchant-icon orbit">
        <Orbit aria-hidden="true" />
      </span>
    );
  if (name === "paperlane")
    return (
      <span className="merchant-icon paper">
        <Layers3 aria-hidden="true" />
      </span>
    );
  return (
    <span className="merchant-icon generic" aria-hidden="true">
      {item.merchant.slice(0, 1).toUpperCase()}
    </span>
  );
}
export function sourceLabel(item: Subscription) {
  return item.id.startsWith("sample-")
    ? "Sample data"
    : item.evidence_type === "observed"
      ? "Observed on your page"
      : "User entered";
}
export function Modal({
  title,
  onClose,
  children,
  className = "",
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => {
      el?.close();
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby={heading}
      className={"dialog " + className}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="dialog-head">
        <h2 id={heading}>{title}</h2>
        <button
          className="icon-btn"
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
        >
          <X size={21} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>;
}
