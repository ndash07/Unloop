"use client";
import {
  ArrowRight,
  CalendarDays,
  CalendarClock,
  ChevronRight,
  CreditCard,
  Layers,
  Radar,
  Wallet,
} from "lucide-react";
import type { Subscription } from "@/lib/workspace-types";
import {
  dateLabel,
  Empty,
  intervalLabels,
  MerchantIcon,
  money,
  shiftDate,
} from "./common";

function Contour() {
  return (
    <svg
      className="contour"
      viewBox="0 0 260 210"
      aria-hidden="true"
      preserveAspectRatio="xMaxYMid slice"
      fill="none"
    >
      {Array.from({ length: 13 }, (_, index) => (
        <path
          key={index}
          transform={"translate(" + index * 6 + " " + index * 4 + ")"}
          d="M206 -48C207 17 66 21 65 79C64 136 204 122 198 182C194 215 152 218 153 252"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      ))}
    </svg>
  );
}

export function SubscriptionRows({
  items,
  onOpen,
}: {
  items: Subscription[];
  onOpen: (item: Subscription) => void;
}) {
  if (!items.length)
    return (
      <Empty>
        No subscriptions here yet. Add one to track its payment details.
      </Empty>
    );
  return (
    <ul className="record-list">
      {items.map((item) => (
        <li key={item.id}>
          <button className="record-row" onClick={() => onOpen(item)}>
            <MerchantIcon item={item} />
            <span className="row-name">
              <strong>{item.merchant}</strong>
              <small>{item.plan_name || "Plan name unknown"}</small>
            </span>
            <span className="row-amount">
              <strong>{money(item.amount, item.currency)}</strong>
              <small>
                {item.status === "cancelled"
                  ? "Marked cancelled"
                  : intervalLabels[item.billing_interval]}
              </small>
            </span>
            <ChevronRight
              className="row-chevron"
              size={16}
              aria-hidden="true"
            />
          </button>
        </li>
      ))}
    </ul>
  );
}

export default function Overview({
  items,
  today,
  onOpen,
  onBrowse,
  onInspect,
}: {
  items: Subscription[];
  today: string;
  onOpen: (item: Subscription) => void;
  onBrowse: () => void;
  onInspect: () => void;
}) {
  const active = items.filter((item) => item.status === "active");
  const totals = new Map<string, number>();
  let priced = 0;
  for (const item of active) {
    if (item.amount === null || item.billing_interval === "other") continue;
    const monthly =
      item.billing_interval === "yearly"
        ? item.amount / 12
        : item.billing_interval === "weekly"
          ? (item.amount * 52) / 12
          : item.amount;
    totals.set(item.currency, (totals.get(item.currency) ?? 0) + monthly);
    priced++;
  }
  const end = shiftDate(today, 30);
  const dates = active
    .flatMap((item) => [
      { item, date: item.next_payment, deadline: false },
      { item, date: item.cancellation_deadline, deadline: true },
    ])
    .filter(
      (
        entry,
      ): entry is { item: Subscription; date: string; deadline: boolean } =>
        Boolean(entry.date && entry.date >= today && entry.date <= end),
    )
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) || Number(b.deadline) - Number(a.deadline),
    );
  const deadlines = dates.filter((entry) => entry.deadline).length;
  const moneyTotals = Array.from(totals.entries());
  return (
    <>
      <div className="metrics">
        <section className="metric spend">
          <Contour />
          <div className="metric-label">
            <Wallet size={17} />
            Monthly equivalent
          </div>
          <div className="metric-number">
            {moneyTotals.length
              ? moneyTotals.map(([currency, value]) => (
                  <span key={currency}>{money(value, currency)}</span>
                ))
              : active.length
                ? "Unknown"
                : "—"}
          </div>
          <p>
            {priced
              ? "Based on " +
                priced +
                " priced " +
                (priced === 1 ? "plan" : "plans")
              : "Add a price and billing interval"}
          </p>
        </section>
        <section className="metric neutral">
          <div className="metric-label">
            <span className="stat-icon blue">
              <Layers size={18} />
            </span>
            Active subscriptions
          </div>
          <div className="metric-number">{active.length}</div>
          <p>Tracked in this workspace</p>
        </section>
        <section className="metric neutral">
          <div className="metric-label">
            <span className="stat-icon amber">
              <CalendarClock size={18} />
            </span>
            Cancellation deadlines
          </div>
          <div className="metric-number">{deadlines}</div>
          <p>In the next 30 days</p>
        </section>
      </div>
      <div className="overview-columns">
        <section className="panel">
          <div className="panel-head">
            <div className="section-icon">
              <CreditCard size={19} />
            </div>
            <h2>Subscriptions</h2>
            <button className="text-btn" onClick={onBrowse}>
              View all <ArrowRight size={15} />
            </button>
          </div>
          <SubscriptionRows items={items.slice(0, 4)} onOpen={onOpen} />
        </section>
        <section className="panel">
          <div className="panel-head">
            <div className="section-icon">
              <CalendarDays size={19} />
            </div>
            <h2>Upcoming dates</h2>
          </div>
          {dates.length ? (
            <ol className="dates">
              {dates.slice(0, 3).map(({ item, date, deadline }) => (
                <li key={item.id + (deadline ? "-deadline" : "-payment")}>
                  <button className="date-row" onClick={() => onOpen(item)}>
                    <span className={"date-tile " + (deadline ? "due" : "")}>
                      <small>{dateLabel(date, { month: "short" })}</small>
                      <b>{dateLabel(date, { day: "numeric" })}</b>
                    </span>
                    <span className="row-name">
                      <strong>{item.merchant}</strong>
                      <small className={deadline ? "deadline" : ""}>
                        {deadline ? "Cancellation deadline" : "Next payment"}
                      </small>
                    </span>
                    {!deadline && (
                      <span className="date-amount">
                        {money(item.amount, item.currency)}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ol>
          ) : (
            <Empty>
              No payment dates or deadlines recorded in the next 30 days.
            </Empty>
          )}
        </section>
      </div>
      <section className="inspect-banner">
        <div className="radar-art" aria-hidden="true">
          <Radar size={34} strokeWidth={1.5} />
        </div>
        <div>
          <h2>Inspect a website</h2>
          <p>
            Paste a website link to find cancellation guidance and your next steps.
          </p>
        </div>
        <button onClick={onInspect} className="btn secondary">
          Open inspector <ArrowRight size={16} />
        </button>
      </section>
    </>
  );
}
