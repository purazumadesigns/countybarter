import { requireUserFromRequest } from "@/lib/auth";
import { sql } from "@/lib/db";
import { assertSameOrigin, cleanText, error, json } from "@/lib/http";
import { ensureSeeded } from "@/lib/seed";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  await ensureSeeded();
  const user = await requireUserFromRequest(request);
  if (user instanceof Response) return user;
  if (!user.is_organizer) return error("Only the organizer can do that.", 403);

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return error("Please try again.");
  }

  const userId = cleanText(body.userId, 40);
  const verified = body.verified === true;
  if (!userId) return error("Please pick a neighbor.");

  const rows = await sql<{ id: string }>(
    "select id from users where id = $1 and is_sample = false and email is not null",
    [userId],
  );
  if (!rows[0]) return error("Neighbor not found.", 404);

  if (verified) {
    await sql(
      `update users
       set verified_at = now(), verified_by = $1, is_trusted = true
       where id = $2`,
      [user.id, userId],
    );
  } else {
    await sql(
      `update users
       set verified_at = null, verified_by = null
       where id = $1`,
      [userId],
    );
  }
  return json({ ok: true, verified });
}
