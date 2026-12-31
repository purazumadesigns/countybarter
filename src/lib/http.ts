export function json(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
}

export function error(message: string, status = 400): Response {
  return json({ error: message }, status);
}

export function isMutating(request: Request): boolean {
  return request.method !== "GET" && request.method !== "HEAD";
}

/** Refuse cross-site writes. Same-origin browser requests send Sec-Fetch-Site: same-origin. */
export function assertSameOrigin(request: Request): Response | null {
  if (!isMutating(request)) return null;
  const site = request.headers.get("sec-fetch-site");
  if (site === "same-origin" || site === "none") return null;
  if (site) return error("Please use the app itself to do that.", 403);
  const origin = request.headers.get("origin");
  if (!origin || origin === "null") return error("Please use the app itself to do that.", 403);
  return null;
}

export function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

export function cleanMultiline(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\r\n/g, "\n").trim().slice(0, max);
}

export function likePattern(query: string): string {
  return `%${query.replace(/[%_\\]/g, "\\$&")}%`;
}
