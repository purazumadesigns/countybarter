"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { NameWithBadge } from "@/components/OrganizerBadge";
import { api } from "@/lib/client";

type Profile = {
  id: string;
  displayName: string;
  bio: string;
  photoId: string | null;
  countyLabel: string;
  isSample: boolean;
  isOrganizer: boolean;
  isVerified?: boolean;
  vouchCount: number;
  vouchedByMe: boolean;
  canVouch: boolean;
  isMe: boolean;
};

type Listing = { id: string; title: string; kind: string; isSample: boolean };

export default function PersonPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState("");

  async function load() {
    const data = await api<{ profile: Profile; listings: Listing[] }>(`/api/profiles/${id}`);
    setProfile(data.profile);
    setListings(data.listings);
  }

  useEffect(() => {
    load().catch((err: Error) => setError(err.message));
    // Load once per profile id.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function vouch() {
    if (!profile) return;
    setProfile({ ...profile, vouchCount: profile.vouchCount + 1, vouchedByMe: true, canVouch: false });
    setNote("Thanks. Your thumbs-up was saved.");
    try {
      await api(`/api/profiles/${id}/vouch`, { method: "POST" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
      await load().catch(() => undefined);
    }
  }

  async function sendReport(event: FormEvent) {
    event.preventDefault();
    try {
      await api("/api/reports", {
        method: "POST",
        body: JSON.stringify({ targetType: "user", targetId: id, reason }),
      });
      setNote("Thank you. The report was saved.");
      setReportOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the report.");
    }
  }

  if (!profile) {
    return (
      <main className="page">
        {error ? <div className="error">{error}</div> : <p>Loading…</p>}
      </main>
    );
  }

  return (
    <main className="page">
      <button className="back btn-ghost" type="button" onClick={() => router.back()}>
        ← Back
      </button>
      <div className="card row">
        <Avatar name={profile.displayName} photoId={profile.photoId} large />
        <div>
          <h1>
            <NameWithBadge name={profile.displayName} organizer={profile.isOrganizer} verified={profile.isVerified} />
          </h1>
          {profile.isSample ? <span className="badge badge-sample">Sample neighbor</span> : null}
          <div className="muted">{profile.countyLabel}</div>
          <div>👍 {profile.vouchCount} thumbs-up</div>
        </div>
      </div>
      {profile.bio ? <p>{profile.bio}</p> : <p className="muted">No bio yet.</p>}
      {error ? <div className="error">{error}</div> : null}
      {note ? <div className="ok">{note}</div> : null}
      {!profile.isMe && profile.canVouch && !profile.vouchedByMe ? (
        <button className="btn btn-primary" type="button" onClick={vouch} style={{ marginBottom: 16 }}>
          Give a thumbs-up
        </button>
      ) : null}
      {profile.vouchedByMe ? <div className="ok">You gave this neighbor a thumbs-up.</div> : null}
      {!profile.isMe && !profile.canVouch && !profile.isSample ? (
        <p className="small muted">You can give a thumbs-up after you have messaged this neighbor.</p>
      ) : null}

      <h2>Active listings</h2>
      {listings.length === 0 ? <p className="muted">No open listings.</p> : null}
      {listings.map((item) => (
        <Link key={item.id} href={`/listings/${item.id}`} className="card" style={{ display: "block", textDecoration: "none", color: "inherit" }}>
          <span className={`badge ${item.kind === "have" ? "badge-have" : "badge-want"}`}>
            {item.kind === "have" ? "HAVE" : "WANT"}
          </span>
          {item.isSample ? <span className="badge badge-sample">Sample</span> : null}
          <h2>{item.title}</h2>
        </Link>
      ))}

      {!profile.isMe ? (
        <button className="btn btn-ghost" type="button" onClick={() => setReportOpen((v) => !v)}>
          Report this neighbor
        </button>
      ) : null}
      {reportOpen ? (
        <form className="stack" onSubmit={sendReport}>
          <label className="field">
            What is wrong?
            <textarea value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
          <button className="btn btn-clay" type="submit">
            Send report
          </button>
        </form>
      ) : null}
    </main>
  );
}
