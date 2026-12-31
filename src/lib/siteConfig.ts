import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { sql } from "@/lib/db";
import {
  PLACEHOLDER_SITE_CONFIG,
  toPublicSiteConfig,
  type PublicSiteConfig,
  type SiteConfig,
} from "@/lib/siteDefaults";

export type { PublicSiteConfig, SampleListing, SampleUser, SiteConfig } from "@/lib/siteDefaults";
export { PLACEHOLDER_SITE_CONFIG, phoneHref, toPublicSiteConfig } from "@/lib/siteDefaults";

const ENV_KEYS: Record<keyof Omit<SiteConfig, "samples">, string> = {
  appName: "APP_NAME",
  appTagline: "APP_TAGLINE",
  appShortName: "APP_SHORT_NAME",
  publicUrl: "APP_PUBLIC_URL",
  emailFrom: "EMAIL_FROM",
  organizerEmail: "ORGANIZER_EMAIL",
  organizerName: "ORGANIZER_NAME",
  organizerPhone: "ORGANIZER_PHONE",
  homeState: "HOME_STATE",
  homeStateName: "HOME_STATE_NAME",
  homeCountyFips: "HOME_COUNTY_FIPS",
  homeCountyName: "HOME_COUNTY_NAME",
  safeMeetingSpot: "SAFE_MEETING_SPOT",
  aboutIntro: "ABOUT_INTRO",
  aboutContact: "ABOUT_CONTACT",
  aboutMeeting: "ABOUT_MEETING",
  aboutSignoff: "ABOUT_SIGNOFF",
};

const DEPLOYMENT_META_KEY = "deployment_config";
const DEPLOYMENT_ASSET_PATH = "/__cursor/assets/county-deployment.json";

const cache = globalThis as unknown as {
  siteConfig?: SiteConfig;
  siteConfigPromise?: Promise<SiteConfig>;
};

function configPath(): string {
  const configured = process.env.COUNTY_CONFIG_PATH?.trim();
  if (configured) return path.resolve(configured);
  return path.join(process.cwd(), "config", "county.json");
}

function assetFilePath(): string {
  return path.join(process.cwd(), "public", "__cursor", "assets", "county-deployment.json");
}

function withoutPublicOrganizerEmail(config: Partial<SiteConfig>): Partial<SiteConfig> {
  const rest = { ...config };
  delete rest.organizerEmail;
  return rest;
}

function readJsonFile(file: string): Partial<SiteConfig> {
  if (!existsSync(file)) return {};
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8")) as Partial<SiteConfig>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function envValue(name: string): string {
  return process.env[name]?.trim() ?? "";
}

function isBuilding(): boolean {
  return process.env.npm_lifecycle_event === "build" || process.env.NEXT_PHASE === "phase-production-build";
}

function hasDeploymentValues(config: Partial<SiteConfig>): boolean {
  const fips = config.homeCountyFips?.trim() ?? "";
  const name = config.organizerName?.trim() ?? "";
  return Boolean(fips && fips !== "00000" && name && name !== PLACEHOLDER_SITE_CONFIG.organizerName);
}

function mergeConfig(file: Partial<SiteConfig>): SiteConfig {
  const merged: SiteConfig = {
    ...PLACEHOLDER_SITE_CONFIG,
    ...file,
    samples: file.samples ?? PLACEHOLDER_SITE_CONFIG.samples,
  };
  for (const [key, envName] of Object.entries(ENV_KEYS) as Array<[keyof typeof ENV_KEYS, string]>) {
    const value = envValue(envName);
    if (value) merged[key] = value;
  }
  merged.organizerEmail = merged.organizerEmail.trim().toLowerCase();
  merged.publicUrl = merged.publicUrl.replace(/\/$/, "");
  return merged;
}

function diskConfig(): Partial<SiteConfig> {
  const countyFile = readJsonFile(configPath());
  if (hasDeploymentValues(countyFile) || countyFile.samples) return countyFile;
  const assetFile = withoutPublicOrganizerEmail(readJsonFile(assetFilePath()));
  if (hasDeploymentValues(assetFile) || assetFile.samples) return assetFile;
  return { ...assetFile, ...countyFile };
}

async function fetchDeploymentAsset(): Promise<Partial<SiteConfig>> {
  const ports = [...new Set([process.env.PORT?.trim(), "3000"].filter(Boolean))] as string[];
  for (const port of ports) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}${DEPLOYMENT_ASSET_PATH}`, {
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      });
      if (!response.ok) continue;
      const parsed = (await response.json()) as Partial<SiteConfig>;
      if (parsed && typeof parsed === "object") return withoutPublicOrganizerEmail(parsed);
    } catch {
      // The published host serves this file at its URL. Try the next local port.
    }
  }
  return {};
}

async function readStoredConfig(): Promise<Partial<SiteConfig>> {
  try {
    const rows = await sql<{ value: string }>("select value from app_meta where key = $1", [DEPLOYMENT_META_KEY]);
    if (!rows[0]?.value) return {};
    const parsed = JSON.parse(rows[0].value) as Partial<SiteConfig>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

async function storeConfig(config: Partial<SiteConfig>): Promise<void> {
  if (!hasDeploymentValues(config)) return;
  try {
    await sql(
      `insert into app_meta (key, value) values ($1, $2)
       on conflict (key) do update set value = excluded.value`,
      [DEPLOYMENT_META_KEY, JSON.stringify(config)],
    );
  } catch {
    // The running app can keep using the loaded settings even if this save fails.
  }
}

/**
 * Load this deployment's settings.
 * Environment variables override config/county.json, the published deployment file, and the saved copy.
 */
export function loadSiteConfig(): SiteConfig {
  if (cache.siteConfig) return cache.siteConfig;
  return mergeConfig(diskConfig());
}

/** Resolve deployment settings before a page or route reads them. */
export async function ensureSiteConfig(): Promise<SiteConfig> {
  if (cache.siteConfig && hasDeploymentValues(cache.siteConfig)) return cache.siteConfig;
  cache.siteConfigPromise ??= resolveSiteConfig().finally(() => {
    cache.siteConfigPromise = undefined;
  });
  return cache.siteConfigPromise;
}

async function resolveSiteConfig(): Promise<SiteConfig> {
  let file = diskConfig();
  if (!isBuilding() && !hasDeploymentValues(file)) {
    const fetched = await fetchDeploymentAsset();
    if (hasDeploymentValues(fetched) || fetched.samples) file = fetched;
  }
  if (!isBuilding() && !hasDeploymentValues(file)) {
    const stored = await readStoredConfig();
    if (hasDeploymentValues(stored) || stored.samples) file = stored;
  } else if (!isBuilding() && hasDeploymentValues(file)) {
    await storeConfig(file);
  }
  const merged = mergeConfig(file);
  if (hasDeploymentValues(merged) || !isBuilding()) {
    if (hasDeploymentValues(merged)) cache.siteConfig = merged;
  }
  return merged;
}

export function publicSiteConfig(config = loadSiteConfig()): PublicSiteConfig {
  return toPublicSiteConfig(config);
}
