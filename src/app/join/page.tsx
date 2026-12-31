"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { CountyPicker } from "@/components/CountyPicker";
import { Logo } from "@/components/Logo";
import { api } from "@/lib/client";
import { useSiteConfig } from "@/components/SiteConfigProvider";

export default function JoinPage() {
  const [step, setStep] = useState(1);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [county, setCounty] = useState<{ fips: string; name: string; state: string } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const site = useSiteConfig();

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (step === 1) {
      if (displayName.trim().length < 2) return setError("Please enter the name neighbors should see.");
      if (!email.includes("@")) return setError("Please enter your email.");
      if (password.length < 8) return setError("Please choose a password with at least 8 characters.");
      setStep(2);
      return;
    }
    if (!county) return setError("Please pick your county.");
    setBusy(true);
    try {
      await api("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify({ displayName, email, password, phone, countyFips: county.fips }),
      });
      window.location.href = "/";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not join.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page no-nav">
      <Link className="back" href="/">
        ← Back
      </Link>
      <Logo />
      <h1>Join {site.appName}</h1>
      <p className="muted">{step === 1 ? "Step 1 of 2: your name and sign-in" : "Step 2 of 2: your county"}</p>
      {error ? <div className="error">{error}</div> : null}
      <form className="stack" onSubmit={onSubmit}>
        {step === 1 ? (
          <>
            <label className="field">
              Your name
              <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} autoComplete="name" />
            </label>
            <label className="field">
              Email
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </label>
            <label className="field">
              Password
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
              />
            </label>
            <label className="field">
              Phone (only your local organizer sees this, for a quick welcome call)
              <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" />
            </label>
            <p className="small muted">Use at least 8 characters. You will use this email and password to sign in. The phone number is optional.</p>
            <button className="btn btn-primary" type="submit">
              Next: pick your county
            </button>
          </>
        ) : (
          <>
            {county ? (
              <div className="ok">
                You picked {county.name}, {county.state}
              </div>
            ) : (
              <CountyPicker onPicked={setCounty} />
            )}
            {county ? (
              <>
                <button className="btn btn-primary" type="submit" disabled={busy}>
                  {busy ? "Joining…" : "Join and see listings"}
                </button>
                <button className="btn btn-secondary" type="button" onClick={() => setCounty(null)}>
                  Pick a different county
                </button>
              </>
            ) : (
              <button className="btn btn-secondary" type="button" onClick={() => setStep(1)}>
                Back to your details
              </button>
            )}
          </>
        )}
      </form>
    </main>
  );
}
