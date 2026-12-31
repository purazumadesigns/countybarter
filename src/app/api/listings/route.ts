import { requireUserFromRequest, tokenFromRequest, userFromToken } from "@/lib/auth";
import { isCategory } from "@/lib/categories";
import { sql } from "@/lib/db";
import { isCountyFips, nearbyCountyFips } from "@/lib/geo";
import { assertSameOrigin, cleanMultiline, cleanText, error, json, likePattern } from "@/lib/http";
import { publicListing, type ListingRow } from "@/lib/listings";
import { newAccountDailyLimitReached, screenListing } from "@/lib/screening";
import { ensureSiteConfig, loadSiteConfig } from "@/lib/siteConfig";
import { ensureSeeded } from "@/lib/seed";

export const runtime = "nodejs";

export async function GET(request: Request) {
  await ensureSeeded();
  await ensureSiteConfig();
  const user = await userFromToken(tokenFromRequest(request));

  const url = new URL(request.url);
  const county = url.searchParams.get("county") || user?.county_fips || loadSiteConfig().homeCountyFips;
  const nearby = url.searchParams.get("nearby") === "1";
  const category = url.searchParams.get("category") ?? "";
  const kind = url.searchParams.get("kind") ?? "";
  const q = cleanText(url.searchParams.get("q") ?? "", 80);
  const mine = url.searchParams.get("mine") === "1";

  if (mine && !user) return error("Please sign in first.", 401);
  if (!isCountyFips(county) && !mine) return error("Please pick a valid county.");
  if (category && !isCategory(category)) return error("Please pick a valid category.");
  if (kind && kind !== "have" && kind !== "want") return error("Please pick Have or Want.");

  const params: unknown[] = [];
  const where = ["l.status = 'active'"];

  if (mine && user) {
    params.push(user.id);
    where.push(`l.user_id = $${params.length}`);
    where.push("l.review_status in ('approved', 'pending', 'rejected')");
  } else {
    where.push("l.review_status = 'approved'");
    const counties = nearby ? nearbyCountyFips(county) : [county];
    params.push(counties);
    where.push(`l.county_fips = any($${params.length}::text[])`);
  }
  if (category) {
    params.push(category);
    where.push(`l.category = $${params.length}`);
  }
  if (kind) {
    params.push(kind);
    where.push(`l.kind = $${params.length}`);
  }
  if (q) {
    params.push(likePattern(q));
    where.push(`(l.title ilike $${params.length} escape '\\' or l.description ilike $${params.length} escape '\\')`);
  }

  const rows = await sql<ListingRow>(
    `select l.*, u.display_name, u.photo_id as owner_photo_id, u.is_organizer as owner_is_organizer,
            (u.verified_at is not null) as owner_is_verified
     from listings l
     join users u on u.id = l.user_id
     where ${where.join(" and ")}
     order by l.created_at desc
     limit 100`,
    params,
  );
  return json({ listings: rows.map((row) => publicListing(row, user)) });
}

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const user = await requireUserFromRequest(request);
  if (user instanceof Response) return user;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return error("Please fill in the form.");
  }

  const kind = cleanText(body.kind, 8);
  const title = cleanText(body.title, 80);
  const description = cleanMultiline(body.description, 1200);
  const category = cleanText(body.category, 40);
  const wants = cleanText(body.wantsInReturn, 160) || "Open to offers";
  const countyFips = cleanText(body.countyFips, 5) || user.county_fips;
  const photoId = body.photoId ? cleanText(body.photoId, 40) : null;

  if (kind !== "have" && kind !== "want") return error("Please choose Have or Want.");
  if (title.length < 3) return error("Please add a short title.");
  if (description.length < 8) return error("Please add a few words of description.");
  if (!isCategory(category)) return error("Please pick a category.");
  if (!isCountyFips(countyFips)) return error("Please pick a valid county.");
  if (photoId) {
    const owned = await sql("select id from photos where id = $1 and owner_id = $2", [photoId, user.id]);
    if (!owned[0]) return error("That photo could not be used.");
  }

  const count = await sql<{ count: string }>(
    "select count(*)::text as count from listings where user_id = $1 and status = 'active'",
    [user.id],
  );
  if (Number(count[0]?.count ?? 0) >= 40) return error("You already have many open listings. Please mark some as traded first.");
  if (await newAccountDailyLimitReached(user.id)) {
    return error("New accounts can post a couple of listings a day. Please try again tomorrow.");
  }

  const screened = await screenListing({
    userId: user.id,
    title,
    description,
    wantsInReturn: wants,
  });
  const reviewStatus = screened.hold ? "pending" : "approved";

  const rows = await sql<{ id: string }>(
    `insert into listings (
       user_id, kind, title, description, category, photo_id, wants_in_return, county_fips, review_status, review_reason
     ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     returning id`,
    [user.id, kind, title, description, category, photoId, wants, countyFips, reviewStatus, screened.reason || null],
  );
  return json({
    id: rows[0].id,
    pending: screened.hold,
    message: screened.hold
      ? "Thanks. Your post is waiting for the local organizer to take a quick look."
      : "",
  });
}
