import { countiesForState, getCounty } from "@/lib/geo";
import { error, json } from "@/lib/http";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const state = (url.searchParams.get("state") ?? "").toUpperCase();
  const fips = url.searchParams.get("fips") ?? "";
  if (fips) {
    const county = getCounty(fips);
    if (!county) return error("County not found.", 404);
    return json({
      county: {
        fips: county.fips,
        name: county.name,
        state: county.state,
        neighbors: county.neighbors.map((id) => {
          const n = getCounty(id);
          return n ? { fips: n.fips, name: n.name, state: n.state } : null;
        }).filter(Boolean),
      },
    });
  }
  if (!state) return error("Please pick a state.");
  return json({
    counties: countiesForState(state).map((c) => ({ fips: c.fips, name: c.name, state: c.state })),
  });
}
