import { createSession, sessionCookie } from "@/lib/auth";
import { sql } from "@/lib/db";
import { assertSameOrigin, cleanText, error, json } from "@/lib/http";
import { consumeResetToken } from "@/lib/passwordReset";
import { hashPassword } from "@/lib/passwords";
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
    return error("Please choose a new password.");
  }

  const token = cleanText(body.token, 80);
  const password = typeof body.password === "string" ? body.password : "";
  if (password.length < 8) return error("Please choose a password with at least 8 characters.");

  const reset = await consumeResetToken(token);
  if (!reset) return error("That reset link is no longer valid. Please ask for a new one.");

  const passwordHash = await hashPassword(password);
  await sql("update users set password_hash = $1 where id = $2", [passwordHash, reset.user_id]);
  await sql("delete from sessions where user_id = $1", [reset.user_id]);

  const session = await createSession(reset.user_id);
  const response = json({ ok: true });
  response.headers.append("set-cookie", sessionCookie(session));
  return response;
}
