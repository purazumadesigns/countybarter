import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

export type CountySite = {
  state: string;
  stateName: string;
  county: string;
  url: string;
};

export type CountySiteGroup = {
  state: string;
  stateName: string;
  sites: CountySite[];
};

function sitesPath(): string {
  return path.join(process.cwd(), "config", "sites.json");
}

function isSite(value: unknown): value is CountySite {
  if (!value || typeof value !== "object") return false;
  const site = value as Partial<CountySite>;
  return Boolean(site.state && site.stateName && site.county && site.url);
}

export function loadCountySites(): CountySite[] {
  const file = sitesPath();
  if (!existsSync(file)) return [];
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8")) as { sites?: unknown };
    const sites = Array.isArray(parsed.sites) ? parsed.sites.filter(isSite) : [];
    return sites
      .map((site) => ({
        state: site.state.trim().toUpperCase(),
        stateName: site.stateName.trim(),
        county: site.county.trim(),
        url: site.url.trim(),
      }))
      .filter((site) => site.url.startsWith("https://") || site.url.startsWith("http://"));
  } catch {
    return [];
  }
}

export function groupCountySites(sites = loadCountySites()): CountySiteGroup[] {
  const groups = new Map<string, CountySiteGroup>();
  for (const site of sites) {
    const key = `${site.stateName}|${site.state}`;
    const group = groups.get(key) ?? { state: site.state, stateName: site.stateName, sites: [] };
    group.sites.push(site);
    groups.set(key, group);
  }
  return [...groups.values()]
    .map((group) => ({
      ...group,
      sites: [...group.sites].sort((a, b) => a.county.localeCompare(b.county)),
    }))
    .sort((a, b) => a.stateName.localeCompare(b.stateName));
}
