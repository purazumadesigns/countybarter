"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useMe } from "@/components/AuthGate";
import { api, formatDate } from "@/lib/client";

type Member = {
  id: string;
  email: string | null;
  displayName: string;
  countyLabel: string;
  phone: string | null;
  verified: boolean;
};

type LogItem = {
  displayName: string;
  email: string | null;
  createdAt: string;
};

type LastMail = {
  email: string;
  ok: boolean;
  error: string | null;
  createdAt: string;
};

export default function HelpSignInPage() {
  const { me } = useMe();
  const [q, setQ] = useState("");
  const [members, setMembers] = useState<Member[]>([]);
  const [log, setLog] = useState<LogItem[]>([]);
  const [lastMail, setLastMail] = useState<LastMail | null>(null);
  const [link, setLink] = useState("");
  const [forName, setForName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!me?.isOrganizer) return;
    api<{ log: LogItem[]; lastMail: LastMail | null }>("/api/organizer/reset-link")
      .then((data) => {
        setLog(data.log);
        setLastMail(data.lastMail);
      })
      .catch(() => undefined);
  }, [me]);

  if (!me) return null;
  if (!me.isOrganizer) {
    return (
      <main className="page">
        <p>This page is only for the organizer.</p>
        <Link href="/">Back to listings</Link>
      </main>
    );
  }

  async function search(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLink("");
    try {
      const data = await api<{ members: Member[] }>(`/api/organizer/members?q=${encodeURIComponent(q.trim())}`);
      setMembers(data.members);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not look up that neighbor.");
    }
  }

  async function makeLink(member: Member) {
    setBusy(true);
    setError("");
    try {
      const data = await api<{ url: string; displayName: string }>("/api/organizer/reset-link", {
        method: "POST",
        body: JSON.stringify({ userId: member.id }),
      });
      setLink(data.url);
      setForName(data.displayName);
      const latest = await api<{ log: LogItem[]; lastMail: LastMail | null }>("/api/organizer/reset-link");
      setLog(latest.log);
      setLastMail(latest.lastMail);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not make a reset link.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page">
      <Link className="back" href="/me">
        ← Back
      </Link>
      <h1>Help a neighbor sign in</h1>
      <p className="muted">
        Look up a member by email or name, then make a one-time reset link you can read or text to them. The link expires
        in 1 hour. You never see or set their password.
      </p>
      {error ? <div className="error">{error}</div> : null}
      <form className="stack" onSubmit={search}>
        <label className="field">
          Email or name
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <button className="btn btn-primary" type="submit">
          Look up neighbor
        </button>
      </form>

      {members.map((member) => (
        <div key={member.id} className="card">
          <strong>{member.displayName}</strong>
          <div className="small muted">
            {member.email} · {member.countyLabel}
            {member.verified ? " · Verified neighbor" : ""}
          </div>
          {member.phone ? (
            <p>
              <a href={`tel:${member.phone.replace(/[^\d+]/g, "")}`}>{member.phone}</a>
            </p>
          ) : (
            <p className="muted">No phone on file.</p>
          )}
          <button
            className="btn btn-secondary"
            type="button"
            disabled={busy}
            onClick={async () => {
              try {
                await api("/api/organizer/verify", {
                  method: "POST",
                  body: JSON.stringify({ userId: member.id, verified: !member.verified }),
                });
                const data = await api<{ members: Member[] }>(`/api/organizer/members?q=${encodeURIComponent(q.trim())}`);
                setMembers(data.members);
              } catch (err) {
                setError(err instanceof Error ? err.message : "Could not update that neighbor.");
              }
            }}
          >
            {member.verified ? "Undo called and verified" : "Called and verified"}
          </button>
          <button className="btn btn-secondary" type="button" disabled={busy} onClick={() => makeLink(member)}>
            Make a reset link
          </button>
        </div>
      ))}

      {link ? (
        <div className="ok">
          <strong>Reset link for {forName}</strong>
          <p className="reset-link">{link}</p>
          <p className="small">Read or text this link to them. It works once and expires in 1 hour.</p>
        </div>
      ) : null}

      {lastMail && !lastMail.ok ? (
        <div className="error">
          Last reset email to {lastMail.email} did not send
          {lastMail.error ? `: ${lastMail.error}` : "."}
        </div>
      ) : null}

      <h2>Recent reset links</h2>
      {log.length === 0 ? <p className="muted">No reset links have been made yet.</p> : null}
      {log.map((item) => (
        <div key={`${item.email}-${item.createdAt}`} className="card">
          <strong>{item.displayName}</strong>
          <div className="small muted">
            {item.email} · {formatDate(item.createdAt)}
          </div>
        </div>
      ))}
    </main>
  );
}
