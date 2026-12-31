import { clearSessionCookie, destroySession, tokenFromRequest } from "@/lib/auth";
import { assertSameOrigin, json } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  await destroySession(tokenFromRequest(request));
  const response = json({ ok: true });
  response.headers.append("set-cookie", clearSessionCookie());
  return response;
}
