import { requireUserFromRequest } from "@/lib/auth";
import { sql } from "@/lib/db";
import { error, json } from "@/lib/http";

export const runtime = "nodejs";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUserFromRequest(request);
  if (user instanceof Response) return user;
  const { id } = await context.params;

  const convos = await sql<{
    id: string;
    listing_id: string;
    user_a: string;
    user_b: string;
    listing_title: string;
    listing_kind: string;
    listing_county_fips: string;
  }>(
    `select c.id, c.listing_id, c.user_a, c.user_b, l.title as listing_title, l.kind as listing_kind,
            l.county_fips as listing_county_fips
     from conversations c
     join listings l on l.id = c.listing_id
     where c.id = $1`,
    [id],
  );
  const convo = convos[0];
  if (!convo || (convo.user_a !== user.id && convo.user_b !== user.id)) {
    return error("Conversation not found.", 404);
  }
  const otherId = convo.user_a === user.id ? convo.user_b : convo.user_a;
  const others = await sql<{ id: string; display_name: string; photo_id: string | null; is_organizer: boolean }>(
    "select id, display_name, photo_id, is_organizer from users where id = $1",
    [otherId],
  );
  const messages = await sql<{ id: string; sender_id: string; body: string; created_at: string }>(
    "select id, sender_id, body, created_at from messages where conversation_id = $1 order by created_at asc limit 300",
    [id],
  );
  await sql(
    `insert into conversation_reads (conversation_id, user_id, last_read_at)
     values ($1, $2, now())
     on conflict (conversation_id, user_id) do update set last_read_at = now()`,
    [id, user.id],
  );

  return json({
    conversation: {
      id: convo.id,
      listingId: convo.listing_id,
      listingTitle: convo.listing_title,
      listingKind: convo.listing_kind,
      listingCountyFips: convo.listing_county_fips,
      otherId,
      otherName: others[0]?.display_name ?? "Neighbor",
      otherPhotoId: others[0]?.photo_id ?? null,
      otherIsOrganizer: Boolean(others[0]?.is_organizer),
    },
    messages: messages.map((m) => ({
      id: m.id,
      senderId: m.sender_id,
      body: m.body,
      createdAt: m.created_at,
      mine: m.sender_id === user.id,
    })),
  });
}
