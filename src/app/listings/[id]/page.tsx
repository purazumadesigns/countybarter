"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { ListingPhoto } from "@/components/ListingPhoto";
import { NameWithBadge } from "@/components/OrganizerBadge";
import { SafeMeetingNote } from "@/components/SafeMeetingNote";
import { useMe } from "@/components/AuthGate";
import { api, formatDate } from "@/lib/client";

type Listing = {
  id: string;
  userId: string;
  kind: "have" | "want";
  title: string;
  description: string;
  categoryLabel: string;
  photoId: string | null;
  wantsInReturn: string;
  countyFips: string;
  countyLabel: string;
  status: string;
  reviewStatus?: string;
  reviewNote?: string | null;
  isSample: boolean;
  createdAt: string;
  ownerName: string;
  ownerPhotoId: string | null;
  ownerIsOrganizer: boolean;
  ownerIsVerified?: boolean;
};

export default function ListingPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { me } = useMe();
  const [listing, setListing] = useState<Listing | null>(null);
  const [mine, setMine] = useState(false);
  const [error, setError] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    api<{ listing: Listing; mine: boolean }>(`/api/listings/${id}`)
      .then((data) => {
        setListing(data.listing);
        setMine(data.mine);
      })
      .catch((err: Error) => setError(err.message));
  }, [id]);

  async function message() {
    try {
      const data = await api<{ id: string }>("/api/conversations/start", {
        method: "POST",
        body: JSON.stringify({ listingId: id }),
      });
      router.push(`/messages/${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start a message.");
    }
  }

  async function markTraded() {
    await api(`/api/listings/${id}`, { method: "PATCH", body: JSON.stringify({ status: "traded" }) });
    router.push("/me");
  }

  async function remove() {
    if (!confirm("Delete this listing?")) return;
    await api(`/api/listings/${id}`, { method: "DELETE" });
    router.push("/");
  }

  async function sendReport(event: FormEvent) {
    event.preventDefault();
    try {
      await api("/api/reports", {
        method: "POST",
        body: JSON.stringify({ targetType: "listing", targetId: id, reason }),
      });
      setNote("Thank you. The report was saved.");
      setReportOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the report.");
    }
  }

  if (error && !listing) {
    return (
      <main className={`page${me ? "" : " no-nav"}`}>
        <div className="error">{error}</div>
        <Link href={me ? "/" : "/browse"}>Back to listings</Link>
      </main>
    );
  }
  if (!listing) {
    return (
      <main className={`page${me ? "" : " no-nav"}`}>
        <p>Loading…</p>
      </main>
    );
  }

  return (
    <main className={`page${me ? "" : " no-nav"}`}>
      <Link className="back" href={me ? "/" : "/browse"}>
        ← Back
      </Link>
      {listing.photoId ? <ListingPhoto photoId={listing.photoId} alt={listing.title} variant="detail" /> : null}
      <div className="row" style={{ marginBottom: 8 }}>
        <span className={`badge ${listing.kind === "have" ? "badge-have" : "badge-want"}`}>
          {listing.kind === "have" ? "HAVE" : "WANT"}
        </span>
        {listing.isSample ? <span className="badge badge-sample">Sample</span> : null}
        {listing.reviewStatus === "pending" ? <span className="badge badge-pending">Waiting for review</span> : null}
        {listing.reviewStatus === "rejected" ? <span className="badge badge-rejected">Not posted</span> : null}
      </div>
      <h1>{listing.title}</h1>
      <p className="muted">
        {listing.categoryLabel} · {listing.countyLabel} · {formatDate(listing.createdAt)}
      </p>
      {listing.isSample ? <div className="banner">This is a sample listing, not a real offer.</div> : null}
      {listing.reviewStatus === "pending" ? (
        <div className="banner">Thanks. Your post is waiting for the local organizer to take a quick look.</div>
      ) : null}
      {listing.reviewStatus === "rejected" ? (
        <div className="banner">
          The local organizer did not post this listing.
          {listing.reviewNote ? ` ${listing.reviewNote}` : ""}
        </div>
      ) : null}
      <div className="card">
        <p>{listing.description}</p>
        <p>
          <strong>In return:</strong> {listing.wantsInReturn}
        </p>
      </div>
      <SafeMeetingNote userCountyFips={me?.countyFips} listingCountyFips={listing.countyFips} />
      <Link href={me ? `/people/${listing.userId}` : "/signin"} className="card row" style={{ textDecoration: "none", color: "inherit" }}>
        <Avatar name={listing.ownerName} photoId={listing.ownerPhotoId} />
        <div>
          <strong>
            <NameWithBadge name={listing.ownerName} organizer={listing.ownerIsOrganizer} verified={listing.ownerIsVerified} />
          </strong>
          <div className="small muted">{me ? "See profile" : "Sign in to see this profile"}</div>
        </div>
      </Link>
      {error ? <div className="error">{error}</div> : null}
      {note ? <div className="ok">{note}</div> : null}
      <div className="stack">
        {mine ? (
          <>
            <Link className="btn btn-secondary" href={`/listings/${listing.id}/edit`}>
              Edit listing
            </Link>
            {listing.status === "active" && listing.reviewStatus !== "pending" && listing.reviewStatus !== "rejected" ? (
              <button className="btn btn-primary" type="button" onClick={markTraded}>
                Mark as traded
              </button>
            ) : null}
            <button className="btn btn-danger" type="button" onClick={remove}>
              Delete listing
            </button>
          </>
        ) : me ? (
          <button className="btn btn-primary" type="button" onClick={message}>
            Message
          </button>
        ) : (
          <Link className="btn btn-primary" href="/signin">
            Sign in to message
          </Link>
        )}
        {!mine && me ? (
          <button className="btn btn-ghost" type="button" onClick={() => setReportOpen((v) => !v)}>
            Report this listing
          </button>
        ) : null}
      </div>
      {reportOpen ? (
        <form className="stack" onSubmit={sendReport} style={{ marginTop: 12 }}>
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
