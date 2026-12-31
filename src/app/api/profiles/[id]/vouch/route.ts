import { requireUserFromRequest } from "@/lib/auth";
import { sql } from "@/lib/db";
import { assertSameOrigin, error, json } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const user = await requireUserFromRequest(request);
  if (user instanceof Response) return user;
  const { id } = await context.params;
  if (id === user.id) return error("You cannot vouch for yourself.");

  const people = await sql<{ is_sample: boolean }>("select is_sample from users where id = $1", [id]);
  if (!people[0] || people[0].is_sample) return error("Neighbor not found.", 404);

  const talked = await sql(
    `select 1 from conversations
     where (user_a = $1 and user_b = $2) or (user_a = $2 and user_b = $1)
     limit 1`,
    [user.id, id],
  );
  if (!talked[0]) return error("You can give a thumbs-up after you have messaged this neighbor.");

  await sql(
    `insert into vouches (from_user, to_user) values ($1, $2)
     on conflict do nothing`,
    [user.id, id],
  );
  return json({ ok: true });
}
