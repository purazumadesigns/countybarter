"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ListingForm, type ListingDraft } from "@/components/ListingForm";
import { api } from "@/lib/client";

export default function EditListingPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [draft, setDraft] = useState<ListingDraft | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<{
      listing: {
        kind: "have" | "want";
        title: string;
        description: string;
        category: string;
        wantsInReturn: string;
        countyFips: string;
        countyLabel: string;
        photoId: string | null;
      };
      mine: boolean;
    }>(`/api/listings/${id}`)
      .then((data) => {
        if (!data.mine) {
          setError("You can only edit your own listings.");
          return;
        }
        setDraft({
          kind: data.listing.kind,
          title: data.listing.title,
          description: data.listing.description,
          category: data.listing.category,
          wantsInReturn: data.listing.wantsInReturn,
          countyFips: data.listing.countyFips,
          countyLabel: data.listing.countyLabel,
          photoId: data.listing.photoId,
        });
      })
      .catch((err: Error) => setError(err.message));
  }, [id]);

  return (
    <main className="page">
      <h1>Edit listing</h1>
      {error ? <div className="error">{error}</div> : null}
      {draft ? (
        <ListingForm
          initial={draft}
          submitLabel="Save changes"
          onSubmit={async (next) => {
            await api(`/api/listings/${id}`, { method: "PATCH", body: JSON.stringify(next) });
            router.push(`/listings/${id}`);
          }}
        />
      ) : (
        <p>Loading…</p>
      )}
    </main>
  );
}
