import { requireUserFromRequest } from "@/lib/auth";
import { sql } from "@/lib/db";
import { assertSameOrigin, cleanText, error, json } from "@/lib/http";
import { getListing, listingIsPublic } from "@/lib/listings";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const user = await requireUserFromRequest(request);
  if (user instanceof Response) return user;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return error("Please try again.");
  }
  const listingId = cleanText(body.listingId, 40);
  const listing = await getListing(listingId);
  if (!listing || listing.status !== "active" || !listingIsPublic(listing)) {
    return error("That listing is not available.", 404);
  }
  if (listing.user_id === user.id) return error("This is your own listing.");
  if (listing.is_sample) return error("This is a sample listing. Message a real neighbor after someone posts.");

  const userA = user.id < listing.user_id ? user.id : listing.user_id;
  const userB = user.id < listing.user_id ? listing.user_id : user.id;

  const existing = await sql<{ id: string }>(
    "select id from conversations where listing_id = $1 and user_a = $2 and user_b = $3",
    [listing.id, userA, userB],
  );
  if (existing[0]) return json({ id: existing[0].id });

  const created = await sql<{ id: string }>(
    "insert into conversations (listing_id, user_a, user_b) values ($1, $2, $3) returning id",
    [listing.id, userA, userB],
  );
  await sql(
    `insert into conversation_reads (conversation_id, user_id, last_read_at)
     values ($1, $2, now()), ($1, $3, now())
     on conflict do nothing`,
    [created[0].id, userA, userB],
  );
  return json({ id: created[0].id });
}
