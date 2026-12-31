import { createHash, randomBytes } from "node:crypto";
import { sql } from "@/lib/db";
import { ensureSiteConfig, loadSiteConfig } from "@/lib/siteConfig";

export const RESET_HOURS = 1;
export const RESET_NEUTRAL_MESSAGE =
  "If that email has an account, we sent a reset link. Check your inbox and spam folder. The link works once and expires in 1 hour.";
export const RESET_EMAIL_UNAVAILABLE_MESSAGE =
  "Email reset is not set up yet. Ask the organizer to help you sign in.";

export function hashResetToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function publicAppOrigin(): string {
  const configured = loadSiteConfig().publicUrl;
  if (configured) return configured;
  return "http://127.0.0.1:3000";
}

export function resetUrl(token: string): string {
  return `${publicAppOrigin()}/reset-password?token=${encodeURIComponent(token)}`;
}

export function requestIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const first = forwarded.split(",")[0]?.trim() ?? "";
  return first.slice(0, 80);
}

export async function createResetToken(
  userId: string,
  createdBy: "email" | "organizer",
  createdByUserId: string | null,
): Promise<{ id: string; token: string; url: string }> {
  await sql(
    `update password_resets
     set used_at = now()
     where user_id = $1 and used_at is null`,
    [userId],
  );
  await ensureSiteConfig();
  const token = randomBytes(32).toString("hex");
  const rows = await sql<{ id: string }>(
    `insert into password_resets (user_id, token_hash, expires_at, created_by, created_by_user_id)
     values ($1, $2, now() + ($3 || ' hours')::interval, $4, $5)
     returning id`,
    [userId, hashResetToken(token), String(RESET_HOURS), createdBy, createdByUserId],
  );
  return { id: rows[0].id, token, url: resetUrl(token) };
}

export async function consumeResetToken(token: string): Promise<{ id: string; user_id: string } | null> {
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  const rows = await sql<{ id: string; user_id: string }>(
    `update password_resets
     set used_at = now()
     where token_hash = $1 and used_at is null and expires_at > now()
     returning id, user_id`,
    [hashResetToken(token)],
  );
  return rows[0] ?? null;
}
