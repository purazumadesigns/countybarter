import { sql } from "@/lib/db";
import { syncOrganizerFlag } from "@/lib/organizer";
import { ensureSiteConfig, loadSiteConfig } from "@/lib/siteConfig";

const cache = globalThis as unknown as { seedPromise?: Promise<void> };

export async function ensureSeeded(): Promise<void> {
  await ensureSiteConfig();
  cache.seedPromise ??= seed().catch((error: unknown) => {
    cache.seedPromise = undefined;
    throw error;
  });
  await cache.seedPromise;
  await syncOrganizerFlag();
}

async function seed(): Promise<void> {
  const existing = await sql<{ value: string }>("select value from app_meta where key = $1", ["samples_seeded"]);
  if (existing[0]) return;

  const priorSamples = await sql<{ id: string }>("select id from users where is_sample = true limit 1");
  if (priorSamples[0]) {
    await sql(
      `insert into app_meta (key, value) values ('samples_seeded', 'yes')
       on conflict (key) do nothing`,
    );
    return;
  }

  const realNeighbors = await sql<{ id: string }>("select id from users where is_sample = false limit 1");
  const realListings = await sql<{ id: string }>("select id from listings where is_sample = false limit 1");
  if (realNeighbors[0] || realListings[0]) {
    await sql(
      `insert into app_meta (key, value) values ('samples_seeded', 'yes')
       on conflict (key) do nothing`,
    );
    return;
  }

  const config = loadSiteConfig();
  const countyFips = config.homeCountyFips;
  if (!countyFips) {
    await sql(
      `insert into app_meta (key, value) values ('samples_seeded', 'yes')
       on conflict (key) do nothing`,
    );
    return;
  }

  for (const user of config.samples.users) {
    await sql(
      `insert into users (id, email, password_hash, display_name, bio, county_fips, is_sample)
       values ($1, null, null, $2, $3, $4, true)
       on conflict (id) do nothing`,
      [user.id, user.name, user.bio, countyFips],
    );
  }

  for (const listing of config.samples.listings) {
    await sql(
      `insert into listings (
         id, user_id, kind, title, description, category, wants_in_return, county_fips, status, is_sample, created_at, updated_at
       ) values (
         $1, $2, $3, $4, $5, $6, $7, $8, 'active', true, now() - ($9 || ' days')::interval, now()
       )
       on conflict (id) do nothing`,
      [
        listing.id,
        listing.user,
        listing.kind,
        listing.title,
        listing.description,
        listing.category,
        listing.wants,
        countyFips,
        String(listing.daysAgo),
      ],
    );
  }

  await sql(
    `insert into app_meta (key, value) values ('samples_seeded', 'yes')
     on conflict (key) do nothing`,
  );
}
