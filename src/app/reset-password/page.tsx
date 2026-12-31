"use client";

import { FormEvent, Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Logo } from "@/components/Logo";
import { api } from "@/lib/client";

function ResetPasswordForm() {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/api/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      });
      window.location.href = "/";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the new password.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page no-nav">
      <Link className="back" href="/signin">
        ← Back
      </Link>
      <Logo />
      <h1>Choose a new password</h1>
      <p className="muted">This link works once and expires in 1 hour.</p>
      {error ? <div className="error">{error}</div> : null}
      {!token ? (
        <div className="error">That reset link is missing. Please ask for a new one.</div>
      ) : (
        <form className="stack" onSubmit={onSubmit}>
          <label className="field">
            New password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
            />
          </label>
          <p className="small muted">Use at least 8 characters.</p>
          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy ? "Saving…" : "Save new password"}
          </button>
        </form>
      )}
      <p>
        <Link href="/forgot-password">Ask for a new reset link</Link>
      </p>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <main className="page no-nav">
          <p>Loading…</p>
        </main>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
