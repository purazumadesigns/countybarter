import { requireUserFromRequest, userFromToken, tokenFromRequest } from "@/lib/auth";
import { sql } from "@/lib/db";
import { countyLabel, isCountyFips } from "@/lib/geo";
import { assertSameOrigin, cleanMultiline, cleanText, error, json } from "@/lib/http";
import { ensureSeeded } from "@/lib/seed";

export const runtime = "nodejs";

export async function GET(request: Request) {
  await ensureSeeded();
  const user = await userFromToken(tokenFromRequest(request));
  if (!user) return json({ signedIn: false });
  const vouches = await sql<{ count: string }>("select count(*)::text as count from vouches where to_user = $1", [
    user.id,
  ]);
  const pending = user.is_organizer
    ? await sql<{ count: string }>(
        "select count(*)::text as count from listings where status <> 'deleted' and review_status = 'pending'",
      )
    : [{ count: "0" }];
  return json({
    signedIn: true,
    id: user.id,
    email: user.email,
    displayName: user.display_name,
    bio: user.bio,
    photoId: user.photo_id,
    countyFips: user.county_fips,
    countyLabel: countyLabel(user.county_fips),
    vouchCount: Number(vouches[0]?.count ?? 0),
    isOrganizer: user.is_organizer,
    pendingCount: Number(pending[0]?.count ?? 0),
  });
}

export async function PATCH(request: Request) {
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

  const displayName = body.displayName === undefined ? user.display_name : cleanText(body.displayName, 40);
  const bio = body.bio === undefined ? user.bio : cleanMultiline(body.bio, 280);
  const countyFips = body.countyFips === undefined ? user.county_fips : cleanText(body.countyFips, 5);
  const photoId = body.photoId === undefined ? user.photo_id : body.photoId === null ? null : cleanText(body.photoId, 40);

  if (displayName.length < 2) return error("Please enter the name neighbors should see.");
  if (!isCountyFips(countyFips)) return error("Please pick a valid county.");
  if (photoId) {
    const owned = await sql("select id from photos where id = $1 and owner_id = $2", [photoId, user.id]);
    if (!owned[0]) return error("That photo could not be used.");
  }

  await sql("update users set display_name = $1, bio = $2, county_fips = $3, photo_id = $4 where id = $5", [
    displayName,
    bio,
    countyFips,
    photoId,
    user.id,
  ]);
  return json({ ok: true });
}
