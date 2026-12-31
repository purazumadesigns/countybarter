export type SampleUser = {
  id: string;
  name: string;
  bio: string;
};

export type SampleListing = {
  id: string;
  user: string;
  kind: "have" | "want";
  title: string;
  description: string;
  category: string;
  wants: string;
  daysAgo: number;
};

export type SiteConfig = {
  appName: string;
  appTagline: string;
  appShortName: string;
  publicUrl: string;
  emailFrom: string;
  organizerEmail: string;
  organizerName: string;
  organizerPhone: string;
  homeState: string;
  homeStateName: string;
  homeCountyFips: string;
  homeCountyName: string;
  safeMeetingSpot: string;
  aboutIntro: string;
  aboutContact: string;
  aboutMeeting: string;
  aboutSignoff: string;
  samples: {
    users: SampleUser[];
    listings: SampleListing[];
  };
};

export type PublicSiteConfig = Omit<SiteConfig, "organizerEmail" | "samples" | "emailFrom" | "publicUrl"> & {
  homeCountyLabel: string;
};

/** Neutral defaults for a new county copy. A deployment overrides them with env vars or config/county.json. */
export const PLACEHOLDER_SITE_CONFIG: SiteConfig = {
  appName: "County Barter",
  appTagline: "Trade with neighbors in your county",
  appShortName: "Barter",
  publicUrl: "",
  emailFrom: "",
  organizerEmail: "",
  organizerName: "County organizer",
  organizerPhone: "",
  homeState: "",
  homeStateName: "your state",
  homeCountyFips: "",
  homeCountyName: "your county",
  safeMeetingSpot: "Meet in a public place, such as a library, store, or community center.",
  aboutIntro:
    "Hi neighbors. This County Barter board is run by a local organizer. We started it because a community is richer when people share what they have.",
  aboutContact: "If you'd like to make sure this board is legit, contact the organizer. We are glad to talk.",
  aboutMeeting: "Meet safely in a public place. You are always welcome to make your trades there.",
  aboutSignoff: "County organizer, County Barter",
  samples: {
    users: [
      {
        id: "11111111-1111-4111-8111-111111111101",
        name: "Sample Neighbor",
        bio: "Sample neighbor. These posts are examples, not real offers.",
      },
    ],
    listings: [
      {
        id: "22222222-2222-4222-8222-222222222201",
        user: "11111111-1111-4111-8111-111111111101",
        kind: "have",
        title: "Extra garden produce",
        description:
          "A sample listing so the board is not empty. Replace or remove sample listings when real neighbors post.",
        category: "garden",
        wants: "Open to offers",
        daysAgo: 1,
      },
    ],
  },
};

export function phoneHref(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits ? `tel:${digits}` : "";
}

export function toPublicSiteConfig(config: SiteConfig): PublicSiteConfig {
  const homeCountyLabel =
    config.homeCountyName && config.homeState
      ? `${config.homeCountyName}, ${config.homeState}`
      : config.homeCountyName || "your county";
  return {
    appName: config.appName,
    appTagline: config.appTagline,
    appShortName: config.appShortName,
    organizerName: config.organizerName,
    organizerPhone: config.organizerPhone,
    homeState: config.homeState,
    homeStateName: config.homeStateName,
    homeCountyFips: config.homeCountyFips,
    homeCountyName: config.homeCountyName,
    homeCountyLabel,
    safeMeetingSpot: config.safeMeetingSpot,
    aboutIntro: config.aboutIntro,
    aboutContact: config.aboutContact,
    aboutMeeting: config.aboutMeeting,
    aboutSignoff: config.aboutSignoff,
  };
}
