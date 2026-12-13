/** Small pure helpers for parsing and displaying numbers. */

/** Parses a user-typed amount ("1,50,000", "25000.5"). Returns null when empty or invalid. */
export function parseAmount(value: string | undefined | null): number | null {
  if (value === undefined || value === null) return null;
  const cleaned = String(value).replace(/[,\s₹]/g, "");
  if (cleaned === "") return null;
  // Reject things like "1e3", "0x10", "12abc" – only plain decimal numbers are accepted.
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

/** ₹1,23,456 style (Indian digit grouping). */
export function formatINR(value: number, fractionDigits = 0): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

export function formatMonths(months: number): string {
  if (!Number.isFinite(months) || months <= 0) return "—";
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const parts: string[] = [];
  if (years > 0) parts.push(`${years} year${years === 1 ? "" : "s"}`);
  if (rest > 0) parts.push(`${rest} month${rest === 1 ? "" : "s"}`);
  return parts.join(" ");
}

export function formatPercent(ratio: number, digits = 0): string {
  if (!Number.isFinite(ratio)) return "—";
  return `${(ratio * 100).toFixed(digits)}%`;
}
