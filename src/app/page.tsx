"use client";

import { useMe } from "@/components/AuthGate";
import { BrowseListings } from "@/components/BrowseListings";
import { Landing } from "@/components/Landing";

export default function HomePage() {
  const { me } = useMe();
  if (!me) return <Landing />;
  return <BrowseListings />;
}
