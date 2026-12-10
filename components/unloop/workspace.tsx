"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import type { User } from "@supabase/supabase-js";
import {
  ChevronRight,
  CircleUserRound,
  CreditCard,
  FlaskConical,
  FolderOpen,
  LayoutDashboard,
  Menu,
  PanelsTopLeft,
  Plus,
  Radar,
  X,
} from "lucide-react";
import { getSupabaseClient, hasSupabaseConfig } from "@/lib/supabase/client";
import {
  deleteSubscription,
  listSubscriptions,
  saveSubscription,
} from "@/lib/workspace";
import type { Subscription, SubscriptionInput } from "@/lib/workspace-types";
import { errorText, sampleSubscriptions } from "./common";
import Overview from "./overview";
import { Detail, SubscriptionForm, Subscriptions } from "./subscriptions";
import Inspector from "./inspector";
import Account from "./account";
import Evidence from "./evidence";

const sections = [
  {
    id: "overview",
    label: "Overview",
    title: "Workspace overview",
    copy: "Your subscriptions, payments, and deadlines in one place.",
    icon: LayoutDashboard,
  },
  {
    id: "subscriptions",
    label: "Subscriptions",
    title: "Subscriptions",
    copy: "Review the billing details and commitments for each plan.",
    icon: CreditCard,
  },
  {
    id: "inspector",
    label: "Inspect website",
    title: "Inspect a website",
    copy: "Find cancellation guidance from the provider’s public sources.",
    icon: Radar,
  },
  {
    id: "files",
    label: "Files & evidence",
    title: "Files & evidence",
    copy: "Keep receipts, plan documents, and cancellation confirmations together.",
    icon: FolderOpen,
  },
  {
    id: "account",
    label: "Account",
    title: "Account",
    copy: "Manage access to your private subscription workspace.",
    icon: CircleUserRound,
  },
] as const;
type Section = (typeof sections)[number]["id"];
function sectionFromHash(): Section | null {
  return (
    sections.find((s) => s.id === window.location.hash.slice(1))?.id ?? null
  );
}
type Editor =
  | { kind: "detail" | "edit"; item: Subscription }
  | { kind: "new" }
  | null;

function Shell({
  user,
  checking,
  today,
  authError,
}: {
  user: User | null;
  checking: boolean;
  today: string;
  authError: string;
}) {
  const sample = !user && !checking;
  const configured = hasSupabaseConfig();
  const [section, setSection] = useState<Section>("overview");
  const [mobile, setMobile] = useState(false);
  const [editor, setEditor] = useState<Editor>(null);
  const [items, setItems] = useState<Subscription[]>(() =>
    sample ? sampleSubscriptions(today) : [],
  );
  const [load, setLoad] = useState(!!user);
  const [retry, setRetry] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const userId = user?.id ?? null;
  useEffect(() => {
    function update() {
      const target = sectionFromHash();
      if (!target) return;
      setSection(target);
      setMobile(false);
      setNotice("");
    }
    update();
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  useEffect(() => {
    let current = true;
    if (userId)
      listSubscriptions(userId)
        .then((rows) => {
          if (current) setItems(rows);
        })
        .catch((e) => {
          if (current) setError(errorText(e));
        })
        .finally(() => {
          if (current) setLoad(false);
        });
    return () => {
      current = false;
    };
  }, [userId, retry]);
  const current = sections.find((s) => s.id === section)!;
  const initials = (user?.email?.slice(0, 1) || "S").toUpperCase();
  const navigate = (target: Section) => {
    setSection(target);
    setMobile(false);
    setNotice("");
    if (sectionFromHash() !== target) window.location.hash = target;
  };
  const open = (item: Subscription) => setEditor({ kind: "detail", item });
  async function save(input: SubscriptionInput) {
    const saved = userId
      ? await saveSubscription(userId, input)
      : {
          ...input,
          id: input.id ?? crypto.randomUUID(),
          owner_id: "sample",
          created_at: today + "T12:00:00Z",
        };
    setItems((list) =>
      list.some((i) => i.id === saved.id)
        ? list.map((i) => (i.id === saved.id ? saved : i))
        : [saved, ...list],
    );
    setEditor(null);
    setNotice(
      sample
        ? "Subscription saved for this sample session."
        : "Subscription saved.",
    );
  }
  async function remove(item: Subscription) {
    if (userId) await deleteSubscription(userId, item.id);
    setItems((rows) => rows.filter((i) => i.id !== item.id));
    setEditor(null);
    setNotice("Subscription removed from this workspace.");
  }
  function navLink(item: (typeof sections)[number]) {
    const Icon = item.icon;
    return (
      <a
        key={item.id}
        href={"#" + item.id}
        className={"nav-link" + (section === item.id ? " selected" : "")}
        aria-current={section === item.id ? "page" : undefined}
        onClick={() => {
          setMobile(false);
          setNotice("");
        }}
      >
        <Icon size={18} aria-hidden="true" />
        {item.label}
      </a>
    );
  }
  return (
    <div className="shell">
      <a
        className="skip"
        href="#content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("content")?.focus();
        }}
      >
        Skip to content
      </a>
      <aside className={"sidebar" + (mobile ? " mobile-open" : "")}>
        <div className="brand-row">
          <a className="brand" href="#overview" aria-label="Unloop overview">
            <Image
              src="/favicon.svg"
              width={36}
              height={36}
              unoptimized
              alt=""
            />
            <b>Unloop</b>
          </a>
          <button
            className="mobile-toggle icon-btn"
            aria-expanded={mobile}
            aria-controls="sidebar-nav"
            aria-label={mobile ? "Close navigation" : "Open navigation"}
            onClick={() => setMobile(!mobile)}
          >
            {mobile ? <X /> : <Menu />}
          </button>
        </div>
        <div className="nav-area" id="sidebar-nav">
          <nav aria-label="Main navigation">
            <div className="nav-label">Workspace</div>
            {sections.slice(0, 4).map(navLink)}
            <div className="nav-label other-nav">Preferences</div>
            {navLink(sections[4])}
          </nav>
          <a className="workspace-identity" href="#account">
            <span className="identity-icon">
              <PanelsTopLeft size={18} aria-hidden="true" />
            </span>
            <span>
              <strong>
                {checking
                  ? "Workspace"
                  : sample
                    ? "Sample workspace"
                    : "Personal workspace"}
              </strong>
              <small>
                {checking
                  ? "Checking account…"
                  : sample
                    ? "Local session"
                    : "Signed in"}
              </small>
            </span>
            <ChevronRight size={14} />
          </a>
        </div>
      </aside>
      <div className="app-body">
        <header className="topbar">
          <div className="breadcrumb">
            <PanelsTopLeft size={16} aria-hidden="true" />
            <span>Workspace</span>
            <ChevronRight size={13} aria-hidden="true" />
            <strong>{current.label}</strong>
          </div>
          <div className="top-right">
            <a
              className={"mode-badge " + (sample ? "sample" : "")}
              href="#account"
            >
              <span className="status-dot" />
              {checking
                ? "Checking account"
                : sample
                  ? "Sample mode"
                  : "Connected"}
            </a>
            <a className="avatar" href="#account" aria-label="Open account">
              {initials}
            </a>
          </div>
        </header>
        <main className="content" id="content" tabIndex={-1}>
          <div className="heading-row">
            <div>
              <h1>{current.title}</h1>
              <p>{current.copy}</p>
            </div>
            {(section === "overview" || section === "subscriptions") && (
              <button
                className="btn primary"
                disabled={checking || load || !!error}
                onClick={() => {
                  setNotice("");
                  setEditor({ kind: "new" });
                }}
              >
                <Plus size={18} />
                Add subscription
              </button>
            )}
          </div>
          {notice && (
            <div role="status" className="notice">
              {notice}
            </div>
          )}
          {authError && (
            <p className="error" role="alert">
              {authError}
            </p>
          )}
          {checking ? (
            <div className="panel padded" role="status">
              Checking your account…
            </div>
          ) : (
            <>
              {(section === "overview" || section === "subscriptions") &&
                (load ? (
                  <div className="panel padded" role="status">
                    Loading your subscriptions…
                  </div>
                ) : error ? (
                  <div className="panel padded">
                    <p className="error" role="alert">
                      {error}
                    </p>
                    <button
                      className="btn secondary"
                      onClick={() => {
                        setLoad(true);
                        setError("");
                        setRetry((n) => n + 1);
                      }}
                    >
                      Retry
                    </button>
                  </div>
                ) : section === "overview" ? (
                  <Overview
                    items={items}
                    today={today}
                    onOpen={open}
                    onBrowse={() => navigate("subscriptions")}
                    onInspect={() => navigate("inspector")}
                  />
                ) : (
                  <Subscriptions items={items} open={open} />
                ))}
              {section === "inspector" && <Inspector userId={userId} />}
              {section === "files" && (
                <Evidence
                  userId={userId}
                  configured={configured}
                  onAccount={() => navigate("account")}
                />
              )}
              {section === "account" && (
                <Account user={user} configured={configured} />
              )}
              {sample &&
                (section === "overview" || section === "subscriptions") && (
                  <p className="sample-note">
                    <FlaskConical size={15} aria-hidden="true" />
                    This workspace includes fictional plans. Changes last until
                    you refresh.
                  </p>
                )}
            </>
          )}
        </main>
      </div>
      {editor?.kind === "detail" && (
        <Detail
          key={editor.item.id}
          item={editor.item}
          edit={() => setEditor({ kind: "edit", item: editor.item })}
          remove={() => remove(editor.item)}
          close={() => setEditor(null)}
          sample={sample}
        />
      )}
      {editor && editor.kind !== "detail" && (
        <SubscriptionForm
          initial={editor.kind === "edit" ? editor.item : undefined}
          save={save}
          close={() => setEditor(null)}
          sample={sample}
        />
      )}
    </div>
  );
}

export default function Workspace({ today }: { today: string }) {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(hasSupabaseConfig);
  const [authError, setAuthError] = useState("");
  useEffect(() => {
    let current = true;
    let revision = 0;
    let clean: (() => void) | undefined;
    try {
      const client = getSupabaseClient();
      if (!client) return;
      const { data } = client.auth.onAuthStateChange((_event, session) => {
        if (current) {
          revision++;
          setUser(session?.user ?? null);
          setChecking(false);
          setAuthError("");
        }
      });
      clean = () => data.subscription.unsubscribe();
      const initial = revision;
      client.auth
        .getUser()
        .then(({ data, error }) => {
          if (current && initial === revision) {
            setUser(data.user);
            setChecking(false);
            if (error && error.name !== "AuthSessionMissingError")
              setAuthError(error.message);
          }
        })
        .catch((e) => {
          if (current && initial === revision) {
            setAuthError(errorText(e));
            setChecking(false);
          }
        });
    } catch (e) {
      queueMicrotask(() => {
        if (current) {
          setAuthError(errorText(e));
          setChecking(false);
        }
      });
    }
    return () => {
      current = false;
      clean?.();
    };
  }, []);
  return (
    <Shell
      key={checking ? "checking" : (user?.id ?? "sample")}
      user={user}
      checking={checking}
      today={today}
      authError={authError}
    />
  );
}
