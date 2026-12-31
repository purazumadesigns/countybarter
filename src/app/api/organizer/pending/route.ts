import { requireUserFromRequest } from "@/lib/auth";
import { sql } from "@/lib/db";
import { assertSameOrigin, cleanMultiline, cleanText, error, json } from "@/lib/http";
import { publicListing, type ListingRow } from "@/lib/listings";
import { ensureSeeded } from "@/lib/seed";

export const runtime = "nodejs";

export async function GET(request: Request) {
  await ensureSeeded();
  const user = await requireUserFromRequest(request);
  if (user instanceof Response) return user;
  if (!user.is_organizer) return error("Only the organizer can do that.", 403);

  const rows = await sql<ListingRow & { owner_phone: string | null }>(
    `select l.*, u.display_name, u.photo_id as owner_photo_id, u.is_organizer as owner_is_organizer,
            (u.verified_at is not null) as owner_is_verified, u.contact_phone as owner_phone
     from listings l
     join users u on u.id = l.user_id
     where l.status <> 'deleted' and l.review_status = 'pending'
     order by l.updated_at desc
     limit 50`,
  );
  return json({
    listings: rows.map((row) => ({
      ...publicListing(row, user),
      ownerPhone: row.owner_phone,
    })),
    count: rows.length,
  });
}

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const user = await requireUserFromRequest(request);
  if (user instanceof Response) return user;
  if (!user.is_organizer) return error("Only the organizer can do that.", 403);

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return error("Please try again.");
  }

  const id = cleanText(body.id, 40);
  const action = cleanText(body.action, 16);
  const note = cleanMultiline(body.note, 240);
  const trust = body.trust === true;
  if (!id) return error("Please pick a listing.");
  if (action !== "approve" && action !== "reject") return error("Please choose Approve or Reject.");

  const rows = await sql<{ id: string; user_id: string; review_status: string }>(
    "select id, user_id, review_status from listings where id = $1 and status <> 'deleted'",
    [id],
  );
  const listing = rows[0];
  if (!listing || listing.review_status !== "pending") return error("That listing is not waiting for review.", 404);

  if (action === "approve") {
    await sql(
      `update listings
       set review_status = 'approved', review_note = null, reviewed_at = now(), updated_at = now()
       where id = $1`,
      [id],
    );
    if (trust) {
      await sql("update users set is_trusted = true where id = $1 and is_sample = false", [listing.user_id]);
    }
    return json({ ok: true });
  }

  await sql(
    `update listings
     set review_status = 'rejected', review_note = $1, reviewed_at = now(), updated_at = now()
     where id = $2`,
    [note || null, id],
  );
  return json({ ok: true });
}
