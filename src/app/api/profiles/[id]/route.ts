import { requireUserFromRequest } from "@/lib/auth";
import { sql } from "@/lib/db";
import { countyLabel } from "@/lib/geo";
import { error, json } from "@/lib/http";
import { publicListing, type ListingRow } from "@/lib/listings";
import { ensureSeeded } from "@/lib/seed";

export const runtime = "nodejs";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  await ensureSeeded();
  const user = await requireUserFromRequest(request);
  if (user instanceof Response) return user;
  const { id } = await context.params;

  const people = await sql<{
    id: string;
    display_name: string;
    bio: string;
    photo_id: string | null;
    county_fips: string;
    is_sample: boolean;
    is_organizer: boolean;
    verified_at: string | null;
  }>("select id, display_name, bio, photo_id, county_fips, is_sample, is_organizer, verified_at from users where id = $1", [id]);
  const person = people[0];
  if (!person) return error("Neighbor not found.", 404);

  const listings = await sql<ListingRow>(
    `select l.*, u.display_name, u.photo_id as owner_photo_id, u.is_organizer as owner_is_organizer,
            (u.verified_at is not null) as owner_is_verified
     from listings l
     join users u on u.id = l.user_id
     where l.user_id = $1 and l.status = 'active' and l.review_status = 'approved'
     order by l.created_at desc`,
    [id],
  );
  const vouches = await sql<{ count: string }>("select count(*)::text as count from vouches where to_user = $1", [id]);
  const mine = await sql("select 1 from vouches where from_user = $1 and to_user = $2", [user.id, id]);
  const talked = await sql(
    `select 1 from conversations
     where (user_a = $1 and user_b = $2) or (user_a = $2 and user_b = $1)
     limit 1`,
    [user.id, id],
  );

  return json({
    profile: {
      id: person.id,
      displayName: person.display_name,
      bio: person.bio,
      photoId: person.photo_id,
      countyFips: person.county_fips,
      countyLabel: countyLabel(person.county_fips),
      isSample: person.is_sample,
      isOrganizer: person.is_organizer,
      isVerified: Boolean(person.verified_at),
      vouchCount: Number(vouches[0]?.count ?? 0),
      vouchedByMe: Boolean(mine[0]),
      canVouch: user.id !== id && Boolean(talked[0]) && !person.is_sample,
      isMe: user.id === id,
    },
    listings: listings.map((row) => publicListing(row, user)),
  });
}
