import { requireUserFromRequest, tokenFromRequest, userFromToken } from "@/lib/auth";
import { isCategory } from "@/lib/categories";
import { sql } from "@/lib/db";
import { isCountyFips } from "@/lib/geo";
import { assertSameOrigin, cleanMultiline, cleanText, error, json } from "@/lib/http";
import { getListing, publicListing } from "@/lib/listings";
import { ensureSeeded } from "@/lib/seed";

export const runtime = "nodejs";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  await ensureSeeded();
  const user = await userFromToken(tokenFromRequest(request));
  const { id } = await context.params;
  const listing = await getListing(id);
  if (!listing) return error("That listing is gone.", 404);
  return json({ listing: publicListing(listing), mine: Boolean(user && listing.user_id === user.id) });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const user = await requireUserFromRequest(request);
  if (user instanceof Response) return user;
  const { id } = await context.params;
  const listing = await getListing(id);
  if (!listing) return error("That listing is gone.", 404);
  if (listing.user_id !== user.id) return error("You can only change your own listings.", 403);

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return error("Please fill in the form.");
  }

  if (body.status === "traded" || body.status === "active") {
    await sql("update listings set status = $1, updated_at = now() where id = $2", [body.status, id]);
    return json({ ok: true });
  }

  const kind = body.kind === undefined ? listing.kind : cleanText(body.kind, 8);
  const title = body.title === undefined ? listing.title : cleanText(body.title, 80);
  const description = body.description === undefined ? listing.description : cleanMultiline(body.description, 1200);
  const category = body.category === undefined ? listing.category : cleanText(body.category, 40);
  const wants = body.wantsInReturn === undefined ? listing.wants_in_return : cleanText(body.wantsInReturn, 160) || "Open to offers";
  const countyFips = body.countyFips === undefined ? listing.county_fips : cleanText(body.countyFips, 5);
  const photoId =
    body.photoId === undefined ? listing.photo_id : body.photoId === null ? null : cleanText(body.photoId, 40);

  if (kind !== "have" && kind !== "want") return error("Please choose Have or Want.");
  if (title.length < 3) return error("Please add a short title.");
  if (description.length < 8) return error("Please add a few words of description.");
  if (!isCategory(category)) return error("Please pick a category.");
  if (!isCountyFips(countyFips)) return error("Please pick a valid county.");
  if (photoId) {
    const owned = await sql("select id from photos where id = $1 and owner_id = $2", [photoId, user.id]);
    if (!owned[0]) return error("That photo could not be used.");
  }

  await sql(
    `update listings
     set kind = $1, title = $2, description = $3, category = $4, wants_in_return = $5,
         county_fips = $6, photo_id = $7, updated_at = now()
     where id = $8`,
    [kind, title, description, category, wants, countyFips, photoId, id],
  );
  return json({ ok: true });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const user = await requireUserFromRequest(request);
  if (user instanceof Response) return user;
  const { id } = await context.params;
  const listing = await getListing(id);
  if (!listing) return error("That listing is gone.", 404);
  if (listing.user_id !== user.id) return error("You can only delete your own listings.", 403);
  await sql("update listings set status = 'deleted', updated_at = now() where id = $1", [id]);
  return json({ ok: true });
}
