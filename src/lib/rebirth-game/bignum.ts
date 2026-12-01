/**
 * 大數工具：安全處理超大數值、NaN／Infinity，並格式化為
 * `1.23 Aa`、`4.56 Bb` 或科學記號。
 */

const SUFFIXES = [
  "",
  "K",
  "M",
  "B",
  "T",
  "Qa",
  "Qi",
  "Sx",
  "Sp",
  "Oc",
  "No",
  "Dc",
  "Aa",
  "Bb",
  "Cc",
  "Dd",
  "Ee",
  "Ff",
  "Gg",
  "Hh",
  "Ii",
  "Jj",
  "Kk",
  "Ll",
  "Mm",
  "Nn",
  "Oo",
  "Pp",
  "Qq",
  "Rr",
  "Ss",
  "Tt",
  "Uu",
  "Vv",
  "Ww",
  "Xx",
  "Yy",
  "Zz",
] as const;

export function sanitizeNumber(value: unknown, fallback = 0): number {
  if (typeof value === "bigint") {
    const asNumber = Number(value);
    return Number.isFinite(asNumber) ? asNumber : fallback;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return fallback;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  if (typeof value !== "number") return fallback;
  if (!Number.isFinite(value)) return fallback;
  return value;
}

export function clampNonNegative(value: unknown, fallback = 0): number {
  return Math.max(0, sanitizeNumber(value, fallback));
}

/** Safe pow for growth curves; guards NaN／Infinity／負底。 */
export function safePow(base: number, exp: number): number {
  const b = sanitizeNumber(base, 0);
  const e = sanitizeNumber(exp, 0);
  if (b < 0) return 0;
  if (e === 0) return 1;
  if (b === 0) return 0;
  const result = Math.pow(b, e);
  return Number.isFinite(result) ? result : Number.MAX_VALUE;
}

export function formatBigNumber(
  value: unknown,
  options?: { digits?: number; scientificFromSuffix?: number }
): string {
  const digits = options?.digits ?? 2;
  const scientificFrom = options?.scientificFromSuffix ?? SUFFIXES.length;
  const n = sanitizeNumber(value, 0);

  if (!Number.isFinite(n)) return "0";
  if (n === 0) return "0";

  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(n);

  if (abs < 1000) {
    if (Number.isInteger(abs)) return `${sign}${abs}`;
    return `${sign}${abs.toFixed(Math.min(digits, 2)).replace(/\.?0+$/, "")}`;
  }

  const tier = Math.floor(Math.log10(abs) / 3);
  if (tier >= scientificFrom || tier >= SUFFIXES.length) {
    return `${sign}${abs.toExponential(digits)}`;
  }

  const scaled = abs / Math.pow(1000, tier);
  const suffix = SUFFIXES[tier] || "";
  const body = scaled
    .toFixed(digits)
    .replace(/\.0+$/, "")
    .replace(/(\.\d*?[1-9])0+$/, "$1");
  return `${sign}${body}${suffix ? ` ${suffix}` : ""}`;
}

/** Parse loose numeric strings from JSONB / forms. */
export function parseAsset(value: unknown): number {
  if (typeof value === "number") return clampNonNegative(value);
  if (typeof value === "string") {
    const cleaned = value.replace(/,/g, "").trim();
    const match = cleaned.match(
      /^([+-]?\d*\.?\d+)(?:\s*([A-Za-z]{1,2}))?$/
    );
    if (!match) return clampNonNegative(Number(cleaned));
    const mag = Number(match[1]);
    const suffix = (match[2] || "").trim();
    if (!suffix) return clampNonNegative(mag);
    const idx = SUFFIXES.findIndex(
      (s) => s.toLowerCase() === suffix.toLowerCase()
    );
    if (idx <= 0) return clampNonNegative(mag);
    return clampNonNegative(mag * Math.pow(1000, idx));
  }
  return 0;
}
