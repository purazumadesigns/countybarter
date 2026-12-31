import { requireUserFromRequest } from "@/lib/auth";
import { sql } from "@/lib/db";
import { assertSameOrigin, cleanMultiline, error, json } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const user = await requireUserFromRequest(request);
  if (user instanceof Response) return user;
  const { id } = await context.params;

  const convos = await sql<{ user_a: string; user_b: string }>(
    "select user_a, user_b from conversations where id = $1",
    [id],
  );
  const convo = convos[0];
  if (!convo || (convo.user_a !== user.id && convo.user_b !== user.id)) {
    return error("Conversation not found.", 404);
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return error("Please write a message.");
  }
  const text = cleanMultiline(body.body, 2000);
  if (text.length < 1) return error("Please write a message.");

  const recent = await sql<{ count: string }>(
    `select count(*)::text as count from messages
     where sender_id = $1 and created_at > now() - interval '1 hour'`,
    [user.id],
  );
  if (Number(recent[0]?.count ?? 0) >= 80) return error("Please wait a bit before sending more messages.");

  const rows = await sql<{ id: string; created_at: string }>(
    "insert into messages (conversation_id, sender_id, body) values ($1, $2, $3) returning id, created_at",
    [id, user.id, text],
  );
  await sql(
    `insert into conversation_reads (conversation_id, user_id, last_read_at)
     values ($1, $2, now())
     on conflict (conversation_id, user_id) do update set last_read_at = now()`,
    [id, user.id],
  );
  return json({ id: rows[0].id, createdAt: rows[0].created_at });
}
