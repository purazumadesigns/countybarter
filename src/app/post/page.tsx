"use client";

import { useRouter } from "next/navigation";
import { useMe } from "@/components/AuthGate";
import { ListingForm } from "@/components/ListingForm";
import { api } from "@/lib/client";

export default function PostPage() {
  const { me } = useMe();
  const router = useRouter();
  if (!me) return null;

  return (
    <main className="page">
      <h1>Post a listing</h1>
      <p className="muted">Say what you have or what you want. Keep it short and clear. Ads and business promotion are not posted.</p>
      <ListingForm
        initial={{
          kind: "have",
          title: "",
          description: "",
          category: "food",
          wantsInReturn: "Open to offers",
          countyFips: me.countyFips,
          countyLabel: me.countyLabel,
          photoId: null,
        }}
        submitLabel="Post listing"
        onSubmit={async (draft) => {
          const data = await api<{ id: string }>("/api/listings", {
            method: "POST",
            body: JSON.stringify(draft),
          });
          router.push(`/listings/${data.id}`);
        }}
      />
    </main>
  );
}
