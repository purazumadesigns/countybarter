import { requireUserFromRequest } from "@/lib/auth";
import { sql } from "@/lib/db";
import { assertSameOrigin, json } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const user = await requireUserFromRequest(request);
  if (user instanceof Response) return user;
  await sql("update listings set status = 'deleted', updated_at = now() where is_sample = true and status <> 'deleted'");
  await sql(
    `insert into app_meta (key, value) values ('samples_removed', 'yes')
     on conflict (key) do update set value = excluded.value`,
  );
  return json({ ok: true });
}
