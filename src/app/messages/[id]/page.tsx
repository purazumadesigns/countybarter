"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/client";
import { SafeMeetingNote } from "@/components/SafeMeetingNote";
import { NameWithBadge, OrganizerBadge } from "@/components/OrganizerBadge";
import { useMe } from "@/components/AuthGate";

type Message = { id: string; body: string; mine: boolean; createdAt: string };

export default function ConversationPage() {
  const { id } = useParams<{ id: string }>();
  const { me } = useMe();
  const [title, setTitle] = useState("");
  const [listingCountyFips, setListingCountyFips] = useState("");
  const [other, setOther] = useState("");
  const [otherId, setOtherId] = useState("");
  const [otherIsOrganizer, setOtherIsOrganizer] = useState(false);
  const [listingId, setListingId] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [sentNote, setSentNote] = useState("");

  useEffect(() => {
    let alive = true;
    async function load() {
      const data = await api<{
        conversation: {
          listingTitle: string;
          otherName: string;
          otherId: string;
          otherIsOrganizer: boolean;
          listingId: string;
          listingCountyFips: string;
        };
        messages: Message[];
      }>(`/api/conversations/${id}`);
      if (!alive) return;
      setTitle(data.conversation.listingTitle);
      setOther(data.conversation.otherName);
      setOtherId(data.conversation.otherId);
      setOtherIsOrganizer(data.conversation.otherIsOrganizer);
      setListingId(data.conversation.listingId);
      setListingCountyFips(data.conversation.listingCountyFips);
      setMessages(data.messages);
      window.dispatchEvent(new Event("cb-unread"));
    }
    load().catch((err: Error) => setError(err.message));
    const timer = setInterval(() => {
      load().catch(() => undefined);
    }, 8000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [id]);

  async function load() {
    const data = await api<{
      conversation: {
        listingTitle: string;
        otherName: string;
        otherId: string;
        otherIsOrganizer: boolean;
        listingId: string;
        listingCountyFips: string;
      };
      messages: Message[];
    }>(`/api/conversations/${id}`);
    setTitle(data.conversation.listingTitle);
    setOther(data.conversation.otherName);
    setOtherId(data.conversation.otherId);
    setOtherIsOrganizer(data.conversation.otherIsOrganizer);
    setListingId(data.conversation.listingId);
    setListingCountyFips(data.conversation.listingCountyFips);
    setMessages(data.messages);
    window.dispatchEvent(new Event("cb-unread"));
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    const text = body.trim();
    if (!text || sending) return;
    setSending(true);
    setError("");
    setSentNote("");
    const optimistic: Message = {
      id: `pending-${Date.now()}`,
      body: text,
      mine: true,
      createdAt: new Date().toISOString(),
    };
    setMessages((current) => [...current, optimistic]);
    setBody("");
    try {
      await api(`/api/conversations/${id}/messages`, {
        method: "POST",
        body: JSON.stringify({ body: text }),
      });
      setSentNote("Message sent.");
      await load();
    } catch (err) {
      setMessages((current) => current.filter((message) => message.id !== optimistic.id));
      setBody(text);
      setError(err instanceof Error ? err.message : "Could not send.");
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="page">
      <Link className="back" href="/messages">
        ← Messages
      </Link>
      <h1>{other ? <NameWithBadge name={other} organizer={otherIsOrganizer} /> : "Conversation"}</h1>
      {otherId ? (
        <Link className="btn btn-secondary" href={`/people/${otherId}`}>
          See {other}&apos;s profile
        </Link>
      ) : null}
      {listingId ? (
        <p className="muted">
          About <Link href={`/listings/${listingId}`}>{title}</Link>
        </p>
      ) : null}
      <SafeMeetingNote userCountyFips={me?.countyFips} listingCountyFips={listingCountyFips} />
      {error ? <div className="error">{error}</div> : null}
      {sentNote ? <div className="ok">{sentNote}</div> : null}
      <div className="card">
        {messages.length === 0 ? <p className="muted">Say hello and ask about the listing.</p> : null}
        {messages.map((message) => (
          <div key={message.id} className={`msg ${message.mine ? "mine" : "theirs"}`}>
            {(message.mine ? me?.isOrganizer : otherIsOrganizer) ? (
              <div className="msg-organizer">
                <OrganizerBadge show />
              </div>
            ) : null}
            {message.body}
          </div>
        ))}
      </div>
      <form className="stack" onSubmit={send}>
        <label className="field">
          Your message
          <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} />
        </label>
        <button className="btn btn-primary" type="submit" disabled={sending}>
          {sending ? "Sending…" : "Send"}
        </button>
      </form>
    </main>
  );
}
