"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { NameWithBadge } from "@/components/OrganizerBadge";
import { api, formatDate } from "@/lib/client";

type Conversation = {
  id: string;
  listingTitle: string;
  listingKind: string;
  otherName: string;
  otherPhotoId: string | null;
  otherIsOrganizer: boolean;
  lastBody: string | null;
  lastAt: string | null;
  unread: number;
};

export default function MessagesPage() {
  const [items, setItems] = useState<Conversation[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ conversations: Conversation[] }>("/api/conversations")
      .then((data) => setItems(data.conversations))
      .catch((err: Error) => setError(err.message));
  }, []);

  return (
    <main className="page">
      <h1>Messages</h1>
      {error ? <div className="error">{error}</div> : null}
      {items.length === 0 ? (
        <div className="card">
          <p>No messages yet. Open a listing and tap Message to start.</p>
        </div>
      ) : null}
      {items.map((item) => (
        <Link key={item.id} href={`/messages/${item.id}`} className="card row" style={{ textDecoration: "none", color: "inherit" }}>
          <Avatar name={item.otherName} photoId={item.otherPhotoId} />
          <div style={{ flex: 1 }}>
            <div className="spread">
              <strong>
                <NameWithBadge name={item.otherName} organizer={item.otherIsOrganizer} />
              </strong>
              {item.unread > 0 ? <span className="badge badge-sample">{item.unread} new</span> : null}
            </div>
            <div className="small muted">
              {item.listingKind === "have" ? "HAVE" : "WANT"}: {item.listingTitle}
            </div>
            <div>{item.lastBody || "No messages yet"}</div>
            {item.lastAt ? <div className="small muted">{formatDate(item.lastAt)}</div> : null}
          </div>
        </Link>
      ))}
    </main>
  );
}
