"use client";

import { createContext, useContext } from "react";
import { PLACEHOLDER_SITE_CONFIG, type PublicSiteConfig } from "@/lib/siteDefaults";

const fallback: PublicSiteConfig = {
  appName: PLACEHOLDER_SITE_CONFIG.appName,
  appTagline: PLACEHOLDER_SITE_CONFIG.appTagline,
  appShortName: PLACEHOLDER_SITE_CONFIG.appShortName,
  organizerName: PLACEHOLDER_SITE_CONFIG.organizerName,
  organizerPhone: PLACEHOLDER_SITE_CONFIG.organizerPhone,
  homeState: PLACEHOLDER_SITE_CONFIG.homeState,
  homeStateName: PLACEHOLDER_SITE_CONFIG.homeStateName,
  homeCountyFips: PLACEHOLDER_SITE_CONFIG.homeCountyFips,
  homeCountyName: PLACEHOLDER_SITE_CONFIG.homeCountyName,
  homeCountyLabel: "your county",
  safeMeetingSpot: PLACEHOLDER_SITE_CONFIG.safeMeetingSpot,
  aboutIntro: PLACEHOLDER_SITE_CONFIG.aboutIntro,
  aboutContact: PLACEHOLDER_SITE_CONFIG.aboutContact,
  aboutMeeting: PLACEHOLDER_SITE_CONFIG.aboutMeeting,
  aboutSignoff: PLACEHOLDER_SITE_CONFIG.aboutSignoff,
};

const SiteConfigContext = createContext<PublicSiteConfig>(fallback);

export function SiteConfigProvider({
  value,
  children,
}: {
  value: PublicSiteConfig;
  children: React.ReactNode;
}) {
  return <SiteConfigContext.Provider value={value}>{children}</SiteConfigContext.Provider>;
}

export function useSiteConfig(): PublicSiteConfig {
  return useContext(SiteConfigContext);
}
