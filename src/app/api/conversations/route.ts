import { requireUserFromRequest } from "@/lib/auth";
import { sql } from "@/lib/db";
import { json } from "@/lib/http";
import { ensureSeeded } from "@/lib/seed";

export const runtime = "nodejs";

type InboxRow = {
  id: string;
  listing_id: string;
  listing_title: string;
  listing_kind: string;
  other_id: string;
  other_name: string;
  other_photo_id: string | null;
  other_is_organizer: boolean;
  last_body: string | null;
  last_at: string | null;
  unread: string;
};

export async function GET(request: Request) {
  await ensureSeeded();
  const user = await requireUserFromRequest(request);
  if (user instanceof Response) return user;

  const rows = await sql<InboxRow>(
    `select
       c.id,
       c.listing_id,
       l.title as listing_title,
       l.kind as listing_kind,
       case when c.user_a = $1 then c.user_b else c.user_a end as other_id,
       u.display_name as other_name,
       u.photo_id as other_photo_id,
       u.is_organizer as other_is_organizer,
       m.body as last_body,
       m.created_at as last_at,
       (
         select count(*)::text from messages mx
         where mx.conversation_id = c.id
           and mx.sender_id <> $1
           and mx.created_at > coalesce(r.last_read_at, 'epoch'::timestamptz)
       ) as unread
     from conversations c
     join listings l on l.id = c.listing_id
     join users u on u.id = case when c.user_a = $1 then c.user_b else c.user_a end
     left join conversation_reads r on r.conversation_id = c.id and r.user_id = $1
     left join lateral (
       select body, created_at from messages
       where conversation_id = c.id
       order by created_at desc
       limit 1
     ) m on true
     where c.user_a = $1 or c.user_b = $1
     order by coalesce(m.created_at, c.created_at) desc`,
    [user.id],
  );

  return json({
    conversations: rows.map((row) => ({
      id: row.id,
      listingId: row.listing_id,
      listingTitle: row.listing_title,
      listingKind: row.listing_kind,
      otherId: row.other_id,
      otherName: row.other_name,
      otherPhotoId: row.other_photo_id,
      otherIsOrganizer: row.other_is_organizer,
      lastBody: row.last_body,
      lastAt: row.last_at,
      unread: Number(row.unread),
    })),
  });
}
