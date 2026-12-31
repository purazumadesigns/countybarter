import { sql } from "@/lib/db";
import { countyLabel } from "@/lib/geo";
import { categoryLabel } from "@/lib/categories";

export type ListingRow = {
  id: string;
  user_id: string;
  kind: "have" | "want";
  title: string;
  description: string;
  category: string;
  photo_id: string | null;
  wants_in_return: string;
  county_fips: string;
  status: "active" | "traded" | "deleted";
  is_sample: boolean;
  created_at: string;
  display_name: string;
  owner_photo_id: string | null;
  owner_is_organizer: boolean;
};

export function publicListing(row: ListingRow) {
  return {
    id: row.id,
    userId: row.user_id,
    kind: row.kind,
    title: row.title,
    description: row.description,
    category: row.category,
    categoryLabel: categoryLabel(row.category),
    photoId: row.photo_id,
    wantsInReturn: row.wants_in_return,
    countyFips: row.county_fips,
    countyLabel: countyLabel(row.county_fips),
    status: row.status,
    isSample: row.is_sample,
    createdAt: row.created_at,
    ownerName: row.display_name,
    ownerPhotoId: row.owner_photo_id,
    ownerIsOrganizer: row.owner_is_organizer,
  };
}

export async function getListing(id: string): Promise<ListingRow | null> {
  const rows = await sql<ListingRow>(
    `select l.*, u.display_name, u.photo_id as owner_photo_id, u.is_organizer as owner_is_organizer
     from listings l
     join users u on u.id = l.user_id
     where l.id = $1 and l.status <> 'deleted'`,
    [id],
  );
  return rows[0] ?? null;
}
