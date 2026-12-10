"use client";
import { useState, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { KeyRound, LockKeyhole, LogOut } from "lucide-react";
import { getSupabaseClient } from "@/lib/supabase/client";
import { errorText } from "./common";

export default function Account({
  user,
  configured,
}: {
  user: User | null;
  configured: boolean;
}) {
  const [create, setCreate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !configured) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const email = String(values.get("email") ?? "").trim();
    const password = String(values.get("password") ?? "");
    setBusy(true);
    setError("");
    setNote("");
    try {
      const client = getSupabaseClient();
      if (!client)
        throw new Error("Connect your Supabase project to enable accounts.");
      if (create) {
        const { data, error } = await client.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: new URL("/", window.location.origin).href,
          },
        });
        if (error) throw error;
        if (!data.session) {
          setNote(
            "Check your email for a confirmation link to finish signing up.",
          );
          form.reset();
        }
      } else {
        const { error } = await client.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      }
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  async function signOut() {
    setBusy(true);
    setError("");
    try {
      const client = getSupabaseClient();
      if (!client) throw new Error("Connection unavailable.");
      const { error } = await client.auth.signOut({ scope: "local" });
      if (error) throw error;
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="account-width stack">
      {!configured && (
        <section className="setup-box">
          <LockKeyhole size={20} />
          <div>
            <h2>Connect your Supabase project to enable accounts</h2>
            <p>
              Run the included migration, add your project URL and publishable
              key to <code>.env.local</code>, then restart the app. The README
              has the setup steps.
            </p>
          </div>
        </section>
      )}
      <section className="panel padded">
        <div className="inline-heading">
          <span className="section-icon blue">
            <KeyRound size={19} />
          </span>
          <h2>
            {user
              ? "Your account"
              : create
                ? "Create an account"
                : "Sign in to Unloop"}
          </h2>
        </div>
        {user ? (
          <>
            <p className="panel-copy">
              Signed in as <strong>{user.email}</strong>.
            </p>
            <button className="btn secondary" disabled={busy} onClick={signOut}>
              <LogOut size={16} />
              {busy ? "Signing out…" : "Sign out"}
            </button>
          </>
        ) : (
          <>
            <p className="panel-copy">
              Save your subscriptions and evidence in a private workspace.
            </p>
            <form onSubmit={submit} className="form auth-form">
              <label>
                Email address
                <input
                  type="email"
                  name="email"
                  autoComplete="username"
                  required
                  disabled={!configured || busy}
                  placeholder="you@example.com"
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  name="password"
                  minLength={create ? 6 : undefined}
                  autoComplete={create ? "new-password" : "current-password"}
                  required
                  disabled={!configured || busy}
                />
              </label>
              <div className="actions">
                <button className="btn primary" disabled={!configured || busy}>
                  {busy
                    ? "Please wait…"
                    : create
                      ? "Create account"
                      : "Sign in"}
                </button>
                <button
                  type="button"
                  className="text-btn"
                  disabled={busy}
                  onClick={() => {
                    setCreate(!create);
                    setNote("");
                    setError("");
                  }}
                >
                  {create ? "Sign in instead" : "Create an account"}
                </button>
              </div>
            </form>
          </>
        )}
        {note && (
          <p className="notice" role="status">
            {note}
          </p>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </section>
    </div>
  );
}
