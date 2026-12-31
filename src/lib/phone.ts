/** Keep an optional contact number tidy. Empty means the neighbor did not share one. */
export function cleanPhone(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/[^\d+().\-\s]/g, "").replace(/\s+/g, " ").trim().slice(0, 30);
}

export function phoneDigits(value: string): string {
  return value.replace(/\D/g, "");
}

export function isOptionalPhone(value: string): boolean {
  if (!value) return true;
  const digits = phoneDigits(value);
  return digits.length >= 7 && digits.length <= 15;
}
