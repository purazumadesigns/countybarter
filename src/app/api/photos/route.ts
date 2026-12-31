import { requireUserFromRequest } from "@/lib/auth";
import { sql } from "@/lib/db";
import { assertSameOrigin, error, json } from "@/lib/http";

export const runtime = "nodejs";

const MAX_BYTES = 450_000;
const MAX_PHOTOS_PER_USER = 60;
const MAX_BYTES_PER_USER = 12_000_000;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const user = await requireUserFromRequest(request);
  if (user instanceof Response) return user;

  const form = await request.formData().catch(() => null);
  const file = form?.get("photo");
  if (!(file instanceof File)) return error("Please choose a photo.");
  if (!ALLOWED.has(file.type)) return error("Please use a JPEG, PNG, or WebP photo.");
  if (file.size > MAX_BYTES) return error("That photo is too large. Please try a smaller one.");

  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.length === 0 || bytes.length > MAX_BYTES) return error("That photo is too large. Please try a smaller one.");

  const usage = await sql<{ count: string; bytes: string }>(
    `select count(*)::text as count, coalesce(sum(octet_length(bytes)), 0)::text as bytes
     from photos where owner_id = $1`,
    [user.id],
  );
  if (Number(usage[0]?.count ?? 0) >= MAX_PHOTOS_PER_USER) {
    return error("You already have many photos saved. Please use a photo you already added.");
  }
  if (Number(usage[0]?.bytes ?? 0) + bytes.length > MAX_BYTES_PER_USER) {
    return error("You already have many photos saved. Please use a photo you already added.");
  }

  const rows = await sql<{ id: string }>(
    "insert into photos (owner_id, mime, bytes) values ($1, $2, $3) returning id",
    [user.id, file.type, bytes],
  );
  return json({ id: rows[0].id });
}
