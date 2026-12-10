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
  const discovery = result?.discovery;
  const destination = discovery?.accountUrl || result?.sources[0]?.url || discovery?.website;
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
      if (mount.current && request.current === controller && !controller.signal.aborted) setResult(data as PolicyInspection);
    } catch (e) {
      if (mount.current && request.current === controller && !controller.signal.aborted) setError(errorText(e));
    } finally {
      if (mount.current && request.current === controller) setBusy("");
    }
  }
  async function keep() {
    if (!result || result.mode === "unavailable" || !userId || busy) return;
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
          <h2>Find your way to cancel</h2>
        </div>
        <p className="panel-copy">
          Paste or drop a website link. We’ll look for public cancellation instructions and a page you can open to take the next step.
        </p>
        <form className="lookup" onSubmit={inspect}
          onDragOver={(event) => { if (!busy) event.preventDefault(); }}
          onDrop={(event) => {
            event.preventDefault();
            if (busy) return;
            const value = event.dataTransfer.getData("text/uri-list") || event.dataTransfer.getData("text/plain");
            const link = value.split(/\r?\n/).find((line) => line.trim() && !line.startsWith("#"));
            if (link) { setUrl(link.trim().slice(0, 2048)); setError(""); }
          }}>
          <label htmlFor="site">Website link</label>
          <div className="lookup-row">
            <div className="input-icon">
              <Globe size={17} />
              <input
                id="site"
                value={url}
                maxLength={2048}
                required
                disabled={busy === "lookup"}
                aria-describedby="lookup-help"
                autoCapitalize="none"
                spellCheck={false}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://… or a website name like adobe.com"
              />
            </div>
            <button className="btn primary" disabled={!!busy}>
              {busy === "lookup" ? "Finding guidance…" : "Find cancellation steps"}
            </button>
          </div>
        </form>
        <p className="helper" id="lookup-help">Public pages only. You sign in and confirm any cancellation on the provider’s website.</p>
        <div className="lookup-status" role="status" aria-live="polite" aria-atomic="true">
          {busy === "lookup" ? "Checking public help and policy pages. This can take up to 30 seconds." : result ? result.title : ""}
        </div>
        {busy === "lookup" && <button className="text-btn" onClick={() => {
          request.current?.abort(); request.current = null; setBusy("");
        }}>Stop lookup</button>}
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
            <span className={"tag " + (discovery && discovery.status !== "found" ? "amber" : "blue")}>
              {discovery ? discovery.status === "found" ? "Public website evidence" : "More information needed" : "Public policy"}
            </span>
            <span className="helper">{result.region}</span>
          </div>
          <h2>{result.title}</h2>
          <p>{result.summary}</p>
          {destination && <div className="actions guidance-action">
            <a className="btn primary" href={destination} target="_blank" rel="noopener noreferrer">
              {discovery?.accountUrl ? "Open account page" : result.sources.length ? "Open cancellation guide" : "Open website"}
              <ExternalLink size={16} aria-hidden="true" />
            </a>
            <span className="helper">Opens in a new tab. You stay in control.</span>
          </div>}
          {discovery?.accountUrl && <p className="helper">Account link found on the source page. Sign-in may be required; your account has not been checked.</p>}
          {result.steps.length > 0 && <section className="cancellation-steps" aria-label="Cancellation steps">
            <h3>{discovery ? "Instructions from the website" : "Cancellation steps"}</h3>
            {discovery?.stepHeading && <p className="helper">{discovery.stepHeading}</p>}
            <ol>{result.steps.map((step, index) => <li key={index}>{step}</li>)}</ol>
            {discovery?.stepsSourceUrl && <a href={discovery.stepsSourceUrl} target="_blank" rel="noopener noreferrer">Read these steps in context <ArrowUpRight size={14} aria-hidden="true" /></a>}
          </section>}
          <p className="notice">{result.accessAfterCancellation}</p>
          {!!result.sources.length && <h3>{discovery ? "What the website says" : "Official sources"}</h3>}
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
          {discovery && <details className="disclosure">
            <summary>Pages checked ({discovery.pages.length})</summary>
            <p className="helper">A limited search of public pages on this website and its subdomains. This does not inspect your signed-in account.</p>
            <ul className="checked-pages">{discovery.pages.map((page, index) => <li key={index}>
              <a href={page.url} target="_blank" rel="noopener noreferrer">{page.title}</a>
              <span className={"tag " + (page.status === "read" ? "green" : "amber")}>{page.status === "read" ? "Read" : "Could not read"}</span>
            </li>)}</ul>
            {discovery.limited && <p className="helper">The page or time limit was reached. You can try a more specific help-article link.</p>}
          </details>}
          {discovery && discovery.status !== "found" && discovery.supportLinks.length > 0 && <section>
            <h3>Help links found on the site</h3>
            <p className="helper">These links may help you continue. Their cancellation instructions have not been verified.</p>
            <ul>{discovery.supportLinks.map((link) => <li key={link.url}><a href={link.url} target="_blank" rel="noopener noreferrer">{link.label}</a></li>)}</ul>
          </section>}
          <details className="disclosure">
            <summary>What this lookup can establish</summary>
            {result.notices.map((note) => (
              <p key={note}>{note}</p>
            ))}
          </details>
          <details className="disclosure">
          <summary>Your payment details are still unknown</summary>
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
          </details>
          <div className="actions">
            {userId && result.mode !== "unavailable" && (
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
