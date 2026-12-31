import { requireUserFromRequest } from "@/lib/auth";
import { sql } from "@/lib/db";
import { assertSameOrigin, cleanMultiline, cleanText, error, json } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const user = await requireUserFromRequest(request);
  if (user instanceof Response) return user;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return error("Please tell us what is wrong.");
  }
  const targetType = cleanText(body.targetType, 16);
  const targetId = cleanText(body.targetId, 40);
  const reason = cleanMultiline(body.reason, 500);
  if (targetType !== "listing" && targetType !== "user") return error("Please choose what you are reporting.");
  if (!targetId) return error("Please choose what you are reporting.");
  if (reason.length < 4) return error("Please say a little about the problem.");

  const recent = await sql<{ count: string }>(
    "select count(*)::text as count from reports where reporter_id = $1 and created_at > now() - interval '1 day'",
    [user.id],
  );
  if (Number(recent[0]?.count ?? 0) >= 20) return error("Please wait before sending more reports.");

  await sql("insert into reports (reporter_id, target_type, target_id, reason) values ($1, $2, $3, $4)", [
    user.id,
    targetType,
    targetId,
    reason,
  ]);
  return json({ ok: true });
}
