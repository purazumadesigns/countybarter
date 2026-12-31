"use client";

import { useSiteConfig } from "@/components/SiteConfigProvider";

export function SafeMeetingNote({
  userCountyFips,
  listingCountyFips,
}: {
  userCountyFips?: string | null;
  listingCountyFips?: string | null;
}) {
  const site = useSiteConfig();
  if (!site.homeCountyFips) return null;
  const show = [userCountyFips, listingCountyFips].some((fips) => fips === site.homeCountyFips);
  if (!show) return null;
  return (
    <div className="meeting-note">
      <strong>Safe meeting spot</strong>
      <p>{site.safeMeetingSpot}</p>
    </div>
  );
}
