import { hashPassword } from "@/lib/passwords";
import { createSession, sessionCookie } from "@/lib/auth";
import { sql } from "@/lib/db";
import { isCountyFips } from "@/lib/geo";
import { assertSameOrigin, cleanText, error, json } from "@/lib/http";
import { cleanPhone, isOptionalPhone } from "@/lib/phone";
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

  const displayName = cleanText(body.displayName, 40);
  const email = cleanText(body.email, 120).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  const countyFips = cleanText(body.countyFips, 5);
  const contactPhone = cleanPhone(body.phone);

  if (displayName.length < 2) return error("Please enter the name neighbors should see.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return error("Please enter a valid email.");
  if (password.length < 8) return error("Please choose a password with at least 8 characters.");
  if (!isOptionalPhone(contactPhone)) return error("Please enter a phone number the organizer can call, or leave it blank.");
  if (!isCountyFips(countyFips)) return error("Please pick your state and county.");

  const taken = await sql("select id from users where email = $1", [email]);
  if (taken[0]) return error("That email already has an account. Please sign in.");

  const passwordHash = await hashPassword(password);
  const rows = await sql<{ id: string }>(
    `insert into users (email, password_hash, display_name, county_fips, contact_phone, is_organizer)
     values ($1, $2, $3, $4, $5, false)
     returning id`,
    [email, passwordHash, displayName, countyFips, contactPhone || null],
  );
  const token = await createSession(rows[0].id);
  const response = json({ ok: true });
  response.headers.append("set-cookie", sessionCookie(token));
  return response;
}
