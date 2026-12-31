import { requireUserFromRequest } from "@/lib/auth";
import { sql } from "@/lib/db";
import { assertSameOrigin, cleanText, error, json } from "@/lib/http";
import { createResetToken } from "@/lib/passwordReset";
import { ensureSeeded } from "@/lib/seed";

export const runtime = "nodejs";

export async function GET(request: Request) {
  await ensureSeeded();
  const user = await requireUserFromRequest(request);
  if (user instanceof Response) return user;
  if (!user.is_organizer) return error("Only the organizer can do that.", 403);

  const rows = await sql<{
    display_name: string;
    email: string | null;
    created_at: string;
  }>(
    `select u.display_name, u.email, l.created_at
     from organizer_reset_log l
     join users u on u.id = l.target_user_id
     where l.organizer_id = $1
     order by l.created_at desc
     limit 12`,
    [user.id],
  );
  const mail = await sql<{ email: string; ok: boolean; error: string | null; created_at: string }>(
    `select email, ok, error, created_at
     from password_reset_mail
     order by created_at desc
     limit 1`,
  );

  return json({
    log: rows.map((row) => ({
      displayName: row.display_name,
      email: row.email,
      createdAt: row.created_at,
    })),
    lastMail: mail[0]
      ? {
          email: mail[0].email,
          ok: mail[0].ok,
          error: mail[0].error,
          createdAt: mail[0].created_at,
        }
      : null,
  });
}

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
    return error("Please pick a neighbor.");
  }
  const memberId = cleanText(body.userId, 40);
  if (!memberId) return error("Please pick a neighbor.");

  const recent = await sql<{ count: string }>(
    `select count(*)::text as count from organizer_reset_log
     where organizer_id = $1 and created_at > now() - interval '1 hour'`,
    [user.id],
  );
  if (Number(recent[0]?.count ?? 0) >= 30) return error("Please wait a little while before making more reset links.");

  const members = await sql<{ id: string; email: string | null; display_name: string; is_sample: boolean }>(
    "select id, email, display_name, is_sample from users where id = $1",
    [memberId],
  );
  const member = members[0];
  if (!member || member.is_sample || !member.email) return error("That neighbor could not be found.", 404);

  const reset = await createResetToken(member.id, "organizer", user.id);
  await sql(
    "insert into organizer_reset_log (organizer_id, target_user_id, reset_id) values ($1, $2, $3)",
    [user.id, member.id, reset.id],
  );

  return json({
    displayName: member.display_name,
    email: member.email,
    url: reset.url,
    expiresIn: "1 hour",
  });
}
