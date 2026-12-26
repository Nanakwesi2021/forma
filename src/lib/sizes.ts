/** Body measurements in centimetres. Development values: confirm against the real size specification before launch. */
export const APPAREL = [["XS", 82, 66], ["S", 90, 74], ["M", 98, 82], ["L", 106, 90], ["XL", 114, 98], ["XXL", 122, 106]] as const;
export const WAIST = [["26", 66], ["28", 71], ["30", 76], ["32", 81], ["34", 86], ["36", 91]] as const;
export const EU = [["38", 24], ["39", 24.7], ["40", 25.3], ["41", 26], ["42", 26.7], ["43", 27.3], ["44", 28], ["45", 28.7]] as const;

/** Smallest size whose measurement covers the body, or null when it is out of range. */
export function suggest(system: "apparel" | "waist" | "eu", cm: number): string | null {
  const rows: readonly (readonly [string, number, ...number[]])[] = system === "apparel" ? APPAREL : system === "waist" ? WAIST : EU;
  const slack = system === "eu" ? 0 : 2;
  if (!(cm > 0) || cm < rows[0][1] * 0.8) return null;
  return rows.find((r) => cm <= r[1] + slack)?.[0] ?? null;
}
