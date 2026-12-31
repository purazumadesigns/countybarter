import { requireUserFromRequest } from "@/lib/auth";
import { sql } from "@/lib/db";
import { countyLabel } from "@/lib/geo";
import { cleanText, error, json, likePattern } from "@/lib/http";
import { ensureSeeded } from "@/lib/seed";

export const runtime = "nodejs";

type MemberRow = {
  id: string;
  email: string | null;
  display_name: string;
  county_fips: string;
  contact_phone: string | null;
  verified_at: string | null;
};

function publicMember(row: MemberRow) {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    countyLabel: countyLabel(row.county_fips),
    phone: row.contact_phone,
    verified: Boolean(row.verified_at),
    verifiedAt: row.verified_at,
  };
}

export async function GET(request: Request) {
  await ensureSeeded();
  const user = await requireUserFromRequest(request);
  if (user instanceof Response) return user;
  if (!user.is_organizer) return error("Only the organizer can do that.", 403);

  const url = new URL(request.url);
  const unverified = url.searchParams.get("unverified") === "1";
  if (unverified) {
    const rows = await sql<MemberRow>(
      `select id, email, display_name, county_fips, contact_phone, verified_at
       from users
       where is_sample = false
         and email is not null
         and verified_at is null
       order by created_at desc
       limit 40`,
    );
    return json({ members: rows.map(publicMember) });
  }

  const q = cleanText(url.searchParams.get("q") ?? "", 80);
  if (q.length < 2) return error("Please type at least 2 letters of a name or email.");

  const rows = await sql<MemberRow>(
    `select id, email, display_name, county_fips, contact_phone, verified_at
     from users
     where is_sample = false
       and email is not null
       and (email ilike $1 escape '\\' or display_name ilike $1 escape '\\')
     order by display_name
     limit 20`,
    [likePattern(q)],
  );

  return json({ members: rows.map(publicMember) });
}
