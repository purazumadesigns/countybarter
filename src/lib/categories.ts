export const CATEGORIES = [
  { id: "food", label: "Food and eggs" },
  { id: "garden", label: "Garden and plants" },
  { id: "tools", label: "Tools and equipment" },
  { id: "firewood", label: "Firewood and fuel" },
  { id: "animals", label: "Animals and livestock supplies" },
  { id: "household", label: "Household" },
  { id: "clothing", label: "Clothing" },
  { id: "crafts", label: "Crafts" },
  { id: "skills", label: "Skills and services" },
  { id: "information", label: "Information and tips" },
  { id: "other", label: "Other" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export function categoryLabel(id: string): string {
  return CATEGORIES.find((c) => c.id === id)?.label ?? "Other";
}

export function isCategory(id: string): id is CategoryId {
  return CATEGORIES.some((c) => c.id === id);
}
