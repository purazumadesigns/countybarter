import geo from "@/data/geo.json";

export type StateInfo = { fips: string; abbr: string; name: string };
export type CountyInfo = { fips: string; name: string; state: string; neighbors: string[] };

const states = geo.states as StateInfo[];
const counties = geo.counties as CountyInfo[];
const countyByFips = new Map(counties.map((c) => [c.fips, c]));
const countiesByState = new Map<string, CountyInfo[]>();
for (const county of counties) {
  const list = countiesByState.get(county.state) ?? [];
  list.push(county);
  countiesByState.set(county.state, list);
}
for (const list of countiesByState.values()) {
  list.sort((a, b) => a.name.localeCompare(b.name));
}

export function allStates(): StateInfo[] {
  return states;
}

export function countiesForState(stateAbbr: string): CountyInfo[] {
  return countiesByState.get(stateAbbr.toUpperCase()) ?? [];
}

export function getCounty(fips: string): CountyInfo | undefined {
  return countyByFips.get(fips);
}

export function isCountyFips(fips: string): boolean {
  return countyByFips.has(fips);
}

export function countyLabel(fips: string): string {
  const county = countyByFips.get(fips);
  if (!county) return "Unknown county";
  return `${county.name}, ${county.state}`;
}

export function nearbyCountyFips(fips: string): string[] {
  const county = countyByFips.get(fips);
  if (!county) return [fips];
  return [fips, ...county.neighbors];
}

export function stateName(abbr: string): string {
  return states.find((s) => s.abbr === abbr.toUpperCase())?.name ?? abbr;
}
