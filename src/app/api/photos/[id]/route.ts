import { tokenFromRequest, userFromToken } from "@/lib/auth";
import { sql } from "@/lib/db";
import { error } from "@/lib/http";

export const runtime = "nodejs";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const user = await userFromToken(tokenFromRequest(request));
  const rows = await sql<{ mime: string; bytes: Buffer | Uint8Array }>(
    `select p.mime, p.bytes
     from photos p
     where p.id = $1
       and (
         p.owner_id = $2
         or exists (
           select 1 from listings l
           where l.photo_id = p.id
             and l.status <> 'deleted'
             and (
               l.review_status = 'approved'
               or l.user_id = $2
               or exists (select 1 from users organizer where organizer.id = $2 and organizer.is_organizer = true)
             )
         )
         or exists (select 1 from users u where u.photo_id = p.id)
       )`,
    [id, user?.id ?? null],
  );
  const photo = rows[0];
  if (!photo) return error("Photo not found.", 404);
  const bytes = Buffer.isBuffer(photo.bytes) ? photo.bytes : Buffer.from(photo.bytes);
  return new Response(new Uint8Array(bytes), {
    headers: {
      "content-type": photo.mime,
      "cache-control": "public, max-age=3600",
    },
  });
}
