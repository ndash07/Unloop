"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  Bookmark,
  Check,
  ExternalLink,
  Globe,
  Radar,
  Trash2,
} from "lucide-react";
import {
  deleteInspection,
  listSavedInspections,
  saveInspection,
} from "@/lib/workspace";
import type { SavedInspection } from "@/lib/workspace-types";
import type { PolicyInspection } from "@/lib/policy-types";
import { dateLabel, errorText } from "./common";

export default function Inspector({ userId }: { userId: string | null }) {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<PolicyInspection | null>(null);
  const [saved, setSaved] = useState<SavedInspection[]>([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [listError, setListError] = useState("");
  const [confirmed, setConfirmed] = useState("");
  const [savedResult, setSavedResult] = useState(false);
  const [retry, setRetry] = useState(0);
  const [loadingList, setLoadingList] = useState(!!userId);
  const mount = useRef(true);
  const request = useRef<AbortController | null>(null);
  useEffect(() => {
    mount.current = true;
    return () => {
      mount.current = false;
      request.current?.abort();
    };
  }, []);
  useEffect(() => {
    let current = true;
    if (userId)
      listSavedInspections(userId)
        .then((rows) => {
          if (current) setSaved(rows);
        })
        .catch((e) => {
          if (current) setListError(errorText(e));
        })
        .finally(() => {
          if (current) setLoadingList(false);
        });
    return () => {
      current = false;
    };
  }, [userId, retry]);
  async function inspect(event: FormEvent) {
    event.preventDefault();
    if (busy || !url.trim()) return;
    const controller = new AbortController();
    request.current = controller;
    setError("");
    setBusy("lookup");
    setResult(null);
    setSavedResult(false);
    try {
      const response = await fetch("/api/inspect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
        signal: controller.signal,
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(
          typeof data === "object" &&
          data !== null &&
          "error" in data &&
          typeof data.error === "string"
            ? data.error
            : "The lookup failed. Try again.",
        );
      if (mount.current) setResult(data as PolicyInspection);
    } catch (e) {
      if (mount.current && !controller.signal.aborted) setError(errorText(e));
    } finally {
      if (mount.current) setBusy("");
    }
  }
  async function keep() {
    if (!result || !userId || busy) return;
    setBusy("save");
    setError("");
    try {
      const row = await saveInspection(userId, result);
      if (mount.current) {
        setSaved((list) => [row, ...list.filter((s) => s.id !== row.id)]);
        setSavedResult(true);
      }
    } catch (e) {
      if (mount.current) setError(errorText(e));
    } finally {
      if (mount.current) setBusy("");
    }
  }
  async function remove(id: string) {
    if (!userId || busy) return;
    setBusy(id);
    setError("");
    try {
      await deleteInspection(userId, id);
      if (mount.current) {
        setSaved((list) => list.filter((s) => s.id !== id));
        setConfirmed("");
        setSavedResult(false);
      }
    } catch (e) {
      if (mount.current) setError(errorText(e));
    } finally {
      if (mount.current) setBusy("");
    }
  }
  return (
    <div className="stack">
      <section className="panel padded">
        <div className="inline-heading">
          <span className="section-icon blue">
            <Radar size={20} />
          </span>
          <h2>Public policy lookup</h2>
        </div>
        <p className="panel-copy">
          Check official guidance from Adobe, Spotify, or Netflix.
        </p>
        <form className="lookup" onSubmit={inspect}>
          <label htmlFor="site">Provider or website</label>
          <div className="lookup-row">
            <div className="input-icon">
              <Globe size={17} />
              <input
                id="site"
                value={url}
                maxLength={2048}
                required
                onChange={(e) => setUrl(e.target.value)}
                placeholder="e.g. adobe.com"
              />
            </div>
            <button className="btn primary" disabled={!!busy}>
              {busy === "lookup" ? "Inspecting…" : "Inspect website"}
            </button>
          </div>
        </form>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </section>
      {result && (
        <section
          className="panel padded inspection-result"
          aria-label="Inspection result"
        >
          <div className="result-top">
            <span className="tag blue">Public policy</span>
            <span className="helper">{result.region}</span>
          </div>
          <h2>{result.title}</h2>
          <p>{result.summary}</p>
          <h3>Official sources</h3>
          <div className="source-list">
            {result.sources.map((source) => (
              <div className="source" key={source.url}>
                <div className="wrap-line">
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {source.title} <ArrowUpRight size={15} />
                  </a>
                  <span
                    className={
                      "tag " + (source.mode === "live" ? "green" : "amber")
                    }
                  >
                    {source.mode === "live"
                      ? "Live check"
                      : "Reviewed reference"}
                  </span>
                </div>
                <p>{source.summary || source.excerpt}</p>
                <small>
                  {source.mode === "live"
                    ? "Checked " + dateLabel(source.checkedAt ?? null)
                    : "Reference reviewed " +
                      dateLabel(source.referenceCheckedAt ?? null)}
                </small>
              </div>
            ))}
          </div>
          <details className="disclosure">
            <summary>Public cancellation guidance</summary>
            <ol>
              {result.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <p>{result.accessAfterCancellation}</p>
            {result.notices.slice(1).map((note) => (
              <p key={note}>{note}</p>
            ))}
          </details>
          <h3>Your payment details</h3>
          <p className="helper">
            Public sources cannot verify the terms of your account.
          </p>
          <dl className="facts">
            {[
              "Payment amount",
              "Billing interval",
              "Commitment",
              "Next payment",
              "Cancellation deadline",
              "Cancellation fee",
            ].map((label) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>Unknown</dd>
              </div>
            ))}
          </dl>
          <div className="actions">
            {result.sources[0] && (
              <a
                className="btn primary"
                href={result.sources[0].url}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open {result.merchant}’s cancellation guide{" "}
                <ExternalLink size={15} />
              </a>
            )}
            {userId && (
              <button
                className="btn secondary"
                disabled={!!busy || savedResult || loadingList}
                onClick={keep}
              >
                {savedResult ? <Check size={16} /> : <Bookmark size={16} />}{" "}
                {savedResult
                  ? "Saved to workspace"
                  : busy === "save"
                    ? "Saving…"
                    : "Save inspection"}
              </button>
            )}
          </div>
        </section>
      )}
      {userId && (
        <section className="panel padded">
          <h2>Saved inspections</h2>
          {listError ? (
            <div className="error" role="alert">
              {listError}{" "}
              <button
                className="text-btn"
                onClick={() => {
                  setListError("");
                  setLoadingList(true);
                  setRetry((v) => v + 1);
                }}
              >
                Retry
              </button>
            </div>
          ) : loadingList ? (
            <p className="helper">Loading inspections…</p>
          ) : !saved.length ? (
            <p className="helper">
              Save a lookup to keep its source details and review date.
            </p>
          ) : (
            saved.map((row) => (
              <div className="saved-row" key={row.id}>
                <button
                  className="entry-link"
                  disabled={!!busy}
                  onClick={() => {
                    setResult(row.inspection);
                    setSavedResult(true);
                  }}
                >
                  {row.inspection.title}
                  <small>{dateLabel(row.created_at)}</small>
                </button>
                {confirmed === row.id ? (
                  <div className="actions">
                    <button
                      className="btn secondary"
                      disabled={!!busy}
                      onClick={() => setConfirmed("")}
                    >
                      Keep
                    </button>
                    <button
                      className="btn danger"
                      disabled={!!busy}
                      onClick={() => remove(row.id)}
                    >
                      Delete inspection
                    </button>
                  </div>
                ) : (
                  <button
                    className="icon-btn"
                    disabled={!!busy}
                    aria-label={"Delete saved " + row.inspection.title}
                    onClick={() => setConfirmed(row.id)}
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            ))
          )}
        </section>
      )}
    </div>
  );
}
