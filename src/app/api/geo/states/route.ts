import { allStates } from "@/lib/geo";
import { json } from "@/lib/http";

export const runtime = "nodejs";

export async function GET() {
  return json({ states: allStates() });
}
