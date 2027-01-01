"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { CountyPicker } from "@/components/CountyPicker";
import { useMe } from "@/components/AuthGate";
import { api, uploadPhoto } from "@/lib/client";
import { InstallButton } from "@/components/InstallApp";
import { NameWithBadge } from "@/components/OrganizerBadge";

type Listing = { id: string; title: string; kind: string; isSample: boolean; reviewStatus?: string; reviewNote?: string | null };

type PendingListing = {
  id: string;
  userId: string;
  title: string;
  description: string;
  ownerName: string;
  ownerPhone?: string | null;
  ownerIsVerified?: boolean;
  reviewReason?: string | null;
};

type Member = {
  id: string;
  displayName: string;
  email: string | null;
  countyLabel: string;
  phone: string | null;
  verified: boolean;
};

export default function MePage() {
  const { me, refresh } = useMe();
  const [listings, setListings] = useState<Listing[]>([]);
  const [pending, setPending] = useState<PendingListing[]>([]);
  const [rejectNotes, setRejectNotes] = useState<Record<string, string>>({});
  const [trustPoster, setTrustPoster] = useState<Record<string, boolean>>({});
  const [bio, setBio] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [memberQuery, setMemberQuery] = useState("");
  const [members, setMembers] = useState<Member[]>([]);
  const [unverified, setUnverified] = useState<Member[]>([]);
  const [picking, setPicking] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!me) return;
    setBio(me.bio);
    setName(me.displayName);
    setPhone(me.contactPhone ?? "");
    api<{ listings: Listing[] }>("/api/listings?mine=1")
      .then((data) => setListings(data.listings))
      .catch((err: Error) => setError(err.message));
    if (!me.isOrganizer) return;
    api<{ listings: PendingListing[] }>("/api/organizer/pending")
      .then((data) => setPending(data.listings))
      .catch((err: Error) => setError(err.message));
    api<{ members: Member[] }>("/api/organizer/members?unverified=1")
      .then((data) => setUnverified(data.members))
      .catch((err: Error) => setError(err.message));
  }, [me]);

  if (!me) return null;

  async function save() {
    try {
      await api("/api/me", { method: "PATCH", body: JSON.stringify({ displayName: name, bio, phone }) });
      await refresh();
      setNote("Profile saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    }
  }

  async function changePhoto(file: File | undefined) {
    if (!file) return;
    try {
      const photoId = await uploadPhoto(file);
      await api("/api/me", { method: "PATCH", body: JSON.stringify({ photoId }) });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save photo.");
    }
  }

  async function changeCounty(county: { fips: string; name: string; state: string }) {
    await api("/api/me", { method: "PATCH", body: JSON.stringify({ countyFips: county.fips }) });
    await refresh();
    setPicking(false);
  }

  async function removeSamples() {
    if (!confirm("Remove all sample listings? This cannot be undone.")) return;
    await api("/api/samples/remove", { method: "POST" });
    setNote("Sample listings were removed.");
    const data = await api<{ listings: Listing[] }>("/api/listings?mine=1");
    setListings(data.listings);
  }

  async function signOut() {
    await api("/api/auth/signout", { method: "POST" });
    window.location.href = "/";
  }

  async function review(id: string, action: "approve" | "reject") {
    try {
      await api("/api/organizer/pending", {
        method: "POST",
        body: JSON.stringify({
          id,
          action,
          note: rejectNotes[id] ?? "",
          trust: action === "approve" ? trustPoster[id] !== false : false,
        }),
      });
      setNote(action === "approve" ? "Listing approved." : "Listing rejected.");
      const data = await api<{ listings: PendingListing[] }>("/api/organizer/pending");
      setPending(data.listings);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save that review.");
    }
  }

  async function reloadOrganizerLists() {
    const pendingData = await api<{ listings: PendingListing[] }>("/api/organizer/pending");
    setPending(pendingData.listings);
    const unverifiedData = await api<{ members: Member[] }>("/api/organizer/members?unverified=1");
    setUnverified(unverifiedData.members);
    if (memberQuery.trim().length >= 2) {
      const found = await api<{ members: Member[] }>(`/api/organizer/members?q=${encodeURIComponent(memberQuery.trim())}`);
      setMembers(found.members);
    }
  }

  async function setVerified(userId: string, verified: boolean) {
    try {
      await api("/api/organizer/verify", { method: "POST", body: JSON.stringify({ userId, verified }) });
      setNote(verified ? "Marked called and verified." : "Verification removed.");
      await reloadOrganizerLists();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update that neighbor.");
    }
  }

  async function lookupMembers() {
    try {
      const found = await api<{ members: Member[] }>(`/api/organizer/members?q=${encodeURIComponent(memberQuery.trim())}`);
      setMembers(found.members);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not look up that neighbor.");
    }
  }

  return (
    <main className="page">
      <h1>My profile</h1>
      {error ? <div className="error">{error}</div> : null}
      {note ? <div className="ok">{note}</div> : null}
      <div className="card row">
        <Avatar name={me.displayName} photoId={me.photoId} large />
        <div>
          <strong>
            <NameWithBadge name={me.displayName} organizer={me.isOrganizer} verified={me.isVerified} />
          </strong>
          <div className="muted">{me.countyLabel}</div>
          <div>👍 {me.vouchCount} thumbs-up</div>
        </div>
      </div>
      <label className="photo-pick">
        Change photo
        <input type="file" accept="image/*" hidden onChange={(e) => changePhoto(e.target.files?.[0])} />
      </label>
      <label className="field">
        Name neighbors see
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="field">
        Short bio
        <textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={280} />
      </label>
      <label className="field">
        Phone (only your local organizer sees this, for a quick welcome call)
        <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" />
      </label>
      <button className="btn btn-primary" type="button" onClick={save}>
        Save profile
      </button>
      <button className="btn btn-secondary" type="button" onClick={() => setPicking((v) => !v)}>
        Change my county
      </button>
      {picking ? <CountyPicker onPicked={changeCounty} /> : null}

      <h2 style={{ marginTop: 20 }}>My listings</h2>
      {listings.length === 0 ? <p className="muted">You have no open listings.</p> : null}
      {listings.map((item) => (
        <Link key={item.id} href={`/listings/${item.id}`} className="card" style={{ display: "block", textDecoration: "none", color: "inherit" }}>
          <span className={`badge ${item.kind === "have" ? "badge-have" : "badge-want"}`}>
            {item.kind === "have" ? "HAVE" : "WANT"}
          </span>
          <h2>{item.title}</h2>
          {item.reviewStatus === "pending" ? <span className="badge badge-pending">Waiting for review</span> : null}
          {item.reviewStatus === "rejected" ? (
            <p className="muted">Not posted{item.reviewNote ? `: ${item.reviewNote}` : "."}</p>
          ) : null}
        </Link>
      ))}

      <div className="stack" style={{ marginTop: 16 }}>
        <InstallButton />
        {me.isOrganizer ? (
          <Link className="btn btn-secondary" href="/help-sign-in">
            Help a neighbor sign in
          </Link>
        ) : null}
        {me.isOrganizer ? (
          <section>
            <h2>
              Posts waiting for review
              {pending.length > 0 ? <span className="review-count">{pending.length}</span> : null}
            </h2>
            {pending.length === 0 ? <p className="muted">No posts are waiting.</p> : null}
            {pending.map((item) => (
              <div key={item.id} className="card">
                <p className="muted">{item.ownerName}</p>
                {item.ownerPhone ? (
                  <p>
                    <a href={`tel:${item.ownerPhone.replace(/[^\d+]/g, "")}`}>{item.ownerPhone}</a>
                  </p>
                ) : (
                  <p className="muted">No phone on file.</p>
                )}
                <button
                  className="btn btn-secondary"
                  type="button"
                  onClick={() => setVerified(item.userId, !item.ownerIsVerified)}
                >
                  {item.ownerIsVerified ? "Undo called and verified" : "Called and verified"}
                </button>
                <h2>{item.title}</h2>
                <p>{item.description}</p>
                {item.reviewReason ? <p className="muted">{item.reviewReason}</p> : null}
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={trustPoster[item.id] !== false}
                    onChange={(e) => setTrustPoster((current) => ({ ...current, [item.id]: e.target.checked }))}
                  />
                  Trust this neighbor for future posts
                </label>
                <label className="field">
                  Note if you reject (optional)
                  <input
                    type="text"
                    value={rejectNotes[item.id] ?? ""}
                    onChange={(e) => setRejectNotes((current) => ({ ...current, [item.id]: e.target.value }))}
                    maxLength={240}
                  />
                </label>
                <div className="stack">
                  <button className="btn btn-primary" type="button" onClick={() => review(item.id, "approve")}>
                    Approve
                  </button>
                  <button className="btn btn-danger" type="button" onClick={() => review(item.id, "reject")}>
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </section>
        ) : null}
        {me.isOrganizer ? (
          <section>
            <h2>Members not verified yet</h2>
            {unverified.length === 0 ? <p className="muted">Every member with an account is verified.</p> : null}
            {unverified.map((member) => (
              <div key={member.id} className="card">
                <strong>{member.displayName}</strong>
                <div className="small muted">
                  {member.email} · {member.countyLabel}
                </div>
                {member.phone ? (
                  <p>
                    <a href={`tel:${member.phone.replace(/[^\d+]/g, "")}`}>{member.phone}</a>
                  </p>
                ) : (
                  <p className="muted">No phone on file.</p>
                )}
                <button className="btn btn-secondary" type="button" onClick={() => setVerified(member.id, true)}>
                  Called and verified
                </button>
              </div>
            ))}
            <h2>Look up a member</h2>
            <label className="field">
              Email or name
              <input type="search" value={memberQuery} onChange={(e) => setMemberQuery(e.target.value)} />
            </label>
            <button className="btn btn-secondary" type="button" onClick={lookupMembers}>
              Look up neighbor
            </button>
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
                <button className="btn btn-secondary" type="button" onClick={() => setVerified(member.id, !member.verified)}>
                  {member.verified ? "Undo called and verified" : "Called and verified"}
                </button>
              </div>
            ))}
          </section>
        ) : null}
        <Link className="btn btn-secondary" href="/about">
          About County Barter
        </Link>
        <Link className="btn btn-secondary" href="/mission">
          Mission
        </Link>
        <Link className="btn btn-secondary" href="/guidelines">
          Community guidelines
        </Link>
        <button className="btn btn-secondary" type="button" onClick={removeSamples}>
          Remove sample listings
        </button>
        <button className="btn btn-ghost" type="button" onClick={signOut}>
          Sign out
        </button>
      </div>
    </main>
  );
}
