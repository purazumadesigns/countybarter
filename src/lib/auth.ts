import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { sql } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";

export const SESSION_COOKIE = "cb_session";
const SESSION_DAYS = 30;

export type SessionUser = {
  id: string;
  email: string;
  display_name: string;
  bio: string;
  photo_id: string | null;
  county_fips: string;
  is_sample: boolean;
  is_organizer: boolean;
};

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await sql("insert into sessions (token_hash, user_id, expires_at) values ($1, $2, $3)", [
    hashToken(token),
    userId,
    expires.toISOString(),
  ]);
  return token;
}

export async function destroySession(token: string | undefined): Promise<void> {
  if (!token) return;
  await sql("delete from sessions where token_hash = $1", [hashToken(token)]);
}

export function sessionCookie(token: string): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 24 * 60 * 60}${secure}`;
}

export function clearSessionCookie(): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

export async function userFromToken(token: string | undefined): Promise<SessionUser | null> {
  if (!token) return null;
  await ensureSeeded();
  const rows = await sql<SessionUser>(
    `select u.id, u.email, u.display_name, u.bio, u.photo_id, u.county_fips, u.is_sample, u.is_organizer
     from sessions s
     join users u on u.id = s.user_id
     where s.token_hash = $1 and s.expires_at > now() and u.is_sample = false`,
    [hashToken(token)],
  );
  return rows[0] ?? null;
}

export async function currentUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  return userFromToken(jar.get(SESSION_COOKIE)?.value);
}

export async function requireUser(): Promise<SessionUser | Response> {
  const user = await currentUser();
  if (!user) {
    return Response.json({ error: "Please sign in first." }, { status: 401, headers: { "cache-control": "private, no-store" } });
  }
  return user;
}

export function tokenFromRequest(request: Request): string | undefined {
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.match(/(?:^|;\s*)cb_session=([^;]+)/);
  return match?.[1];
}

export async function requireUserFromRequest(request: Request): Promise<SessionUser | Response> {
  const user = await userFromToken(tokenFromRequest(request));
  if (!user) {
    return Response.json({ error: "Please sign in first." }, { status: 401, headers: { "cache-control": "private, no-store" } });
  }
  return user;
}
