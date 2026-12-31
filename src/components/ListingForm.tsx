"use client";

import { FormEvent, useState } from "react";
import { CATEGORIES } from "@/lib/categories";
import { uploadPhoto } from "@/lib/client";
import { CountyPicker } from "@/components/CountyPicker";

export type ListingDraft = {
  kind: "have" | "want";
  title: string;
  description: string;
  category: string;
  wantsInReturn: string;
  countyFips: string;
  countyLabel: string;
  photoId: string | null;
};

export function ListingForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial: ListingDraft;
  submitLabel: string;
  onSubmit: (draft: ListingDraft) => Promise<void>;
}) {
  const [draft, setDraft] = useState(initial);
  const [openOffers, setOpenOffers] = useState(initial.wantsInReturn === "Open to offers");
  const [pickingCounty, setPickingCounty] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handlePhoto(file: File | undefined) {
    if (!file) return;
    setError("");
    try {
      const photoId = await uploadPhoto(file);
      setDraft((d) => ({ ...d, photoId }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add that photo.");
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onSubmit({
        ...draft,
        wantsInReturn: openOffers ? "Open to offers" : draft.wantsInReturn.trim() || "Open to offers",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="stack" onSubmit={handleSubmit}>
      {error ? <div className="error">{error}</div> : null}
      <div className="choice-grid">
        <button
          type="button"
          className={`choice${draft.kind === "have" ? " on-have" : ""}`}
          onClick={() => setDraft({ ...draft, kind: "have" })}
        >
          I HAVE this
        </button>
        <button
          type="button"
          className={`choice${draft.kind === "want" ? " on-want" : ""}`}
          onClick={() => setDraft({ ...draft, kind: "want" })}
        >
          I WANT this
        </button>
      </div>
      <label className="field">
        Title
        <input type="text" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} maxLength={80} />
      </label>
      <label className="field">
        Description
        <textarea
          value={draft.description}
          onChange={(e) => setDraft({ ...draft, description: e.target.value })}
          maxLength={1200}
        />
      </label>
      <label className="field">
        Category
        <select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </label>
      <label className="photo-pick">
        {draft.photoId ? "Photo added. Tap to change." : "Add a photo (optional)"}
        <input
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => handlePhoto(e.target.files?.[0])}
        />
      </label>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {draft.photoId ? <img className="thumb" src={`/api/photos/${draft.photoId}`} alt="Listing photo" /> : null}
      <label className="switch">
        <input type="checkbox" checked={openOffers} onChange={(e) => setOpenOffers(e.target.checked)} />
        Open to offers
      </label>
      {!openOffers ? (
        <label className="field">
          What would you like in return?
          <input
            type="text"
            value={draft.wantsInReturn === "Open to offers" ? "" : draft.wantsInReturn}
            onChange={(e) => setDraft({ ...draft, wantsInReturn: e.target.value })}
            maxLength={160}
          />
        </label>
      ) : null}
      <div className="card">
        <p>
          <strong>County:</strong> {draft.countyLabel}
        </p>
        <button type="button" className="btn btn-secondary" onClick={() => setPickingCounty((v) => !v)}>
          {pickingCounty ? "Keep this county" : "Choose a different county"}
        </button>
        {pickingCounty ? (
          <CountyPicker
            onPicked={(county) => {
              setDraft({
                ...draft,
                countyFips: county.fips,
                countyLabel: `${county.name}, ${county.state}`,
              });
              setPickingCounty(false);
            }}
          />
        ) : null}
      </div>
      <button className="btn btn-primary" type="submit" disabled={busy}>
        {busy ? "Saving…" : submitLabel}
      </button>
    </form>
  );
}
