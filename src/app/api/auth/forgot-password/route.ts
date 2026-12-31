import { sql } from "@/lib/db";
import { resetEmailAvailable, sendPasswordResetEmail } from "@/lib/email";
import { assertSameOrigin, cleanText, error, json } from "@/lib/http";
import {
  createResetToken,
  requestIp,
  RESET_EMAIL_UNAVAILABLE_MESSAGE,
  RESET_NEUTRAL_MESSAGE,
} from "@/lib/passwordReset";
import { ensureSeeded } from "@/lib/seed";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  await ensureSeeded();

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return error("Please enter your email.");
  }

  const email = cleanText(body.email, 120).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return error("Please enter a valid email.");

  const ip = requestIp(request);
  await sql("insert into password_reset_requests (email, ip) values ($1, $2)", [email, ip]);

  const emailCount = await sql<{ count: string }>(
    `select count(*)::text as count from password_reset_requests
     where email = $1 and created_at > now() - interval '1 hour'`,
    [email],
  );
  const ipCount = await sql<{ count: string }>(
    `select count(*)::text as count from password_reset_requests
     where ip = $1 and ip <> '' and created_at > now() - interval '1 hour'`,
    [ip],
  );
  if (Number(emailCount[0]?.count ?? 0) > 3 || Number(ipCount[0]?.count ?? 0) > 10) {
    return error("Please wait a little while before asking again.");
  }

  if (!resetEmailAvailable()) {
    return json({ ok: true, message: RESET_EMAIL_UNAVAILABLE_MESSAGE });
  }

  const users = await sql<{ id: string; email: string; is_sample: boolean }>(
    "select id, email, is_sample from users where email = $1",
    [email],
  );
  const user = users[0];
  if (user && !user.is_sample && user.email) {
    const reset = await createResetToken(user.id, "email", null);
    const sent = await sendPasswordResetEmail(user.email, reset.url).catch((err: unknown) => ({
      ok: false,
      error: err instanceof Error ? err.message : "Could not send the reset email.",
    }));
    const mailError = sent.ok ? null : (sent.error ?? "Could not send the reset email.").slice(0, 500);
    await sql("insert into password_reset_mail (email, ok, error) values ($1, $2, $3)", [
      user.email,
      sent.ok,
      mailError,
    ]).catch(() => undefined);
  }

  return json({ ok: true, message: RESET_NEUTRAL_MESSAGE });
}
