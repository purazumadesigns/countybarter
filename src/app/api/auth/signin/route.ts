import { createSession, sessionCookie } from "@/lib/auth";
import { sql } from "@/lib/db";
import { verifyPassword } from "@/lib/passwords";
import { assertSameOrigin, cleanText, error, json } from "@/lib/http";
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
    return error("Please fill in the form.");
  }

  const email = cleanText(body.email, 120).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  const rows = await sql<{ id: string; password_hash: string | null; is_sample: boolean }>(
    "select id, password_hash, is_sample from users where email = $1",
    [email],
  );
  const user = rows[0];
  if (!user || user.is_sample || !user.password_hash || !(await verifyPassword(password, user.password_hash))) {
    return error("Email or password did not match.", 401);
  }
  const token = await createSession(user.id);
  const response = json({ ok: true });
  response.headers.append("set-cookie", sessionCookie(token));
  return response;
}
