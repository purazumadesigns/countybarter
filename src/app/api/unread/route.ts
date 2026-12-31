import { requireUserFromRequest } from "@/lib/auth";
import { sql } from "@/lib/db";
import { json } from "@/lib/http";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const user = await requireUserFromRequest(request);
  if (user instanceof Response) return user;
  const rows = await sql<{ count: string }>(
    `select count(*)::text as count
     from messages m
     join conversations c on c.id = m.conversation_id
     left join conversation_reads r on r.conversation_id = c.id and r.user_id = $1
     where (c.user_a = $1 or c.user_b = $1)
       and m.sender_id <> $1
       and m.created_at > coalesce(r.last_read_at, 'epoch'::timestamptz)`,
    [user.id],
  );
  return json({ unread: Number(rows[0]?.count ?? 0) });
}
