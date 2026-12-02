/** CalcBoom shared calculator types */

export type CalcRating = "good" | "caution" | "trap";

export type CalcRatingMeta = {
  rating: CalcRating;
  label: string;
  emoji: "🟢" | "🟡" | "🔴";
  tone: "good" | "caution" | "trap";
};

export const RATING_META: Record<CalcRating, CalcRatingMeta> = {
  good: {
    rating: "good",
    label: "划得來",
    emoji: "🟢",
    tone: "good",
  },
  caution: {
    rating: "caution",
    label: "算準再上",
    emoji: "🟡",
    tone: "caution",
  },
  trap: {
    rating: "trap",
    label: "容易踩坑",
    emoji: "🔴",
    tone: "trap",
  },
};

export type CalculatorKind = "shopping" | "sidehustle" | "subscription";

export type CalculatorResultBase = {
  kind: CalculatorKind;
  rating: CalcRating;
  ratingMeta: CalcRatingMeta;
  headline: string;
  tips: [string, string, string];
  /** Free tier may only expose the first tip */
  freeTipCount: number;
};

/** Round money to nearest TWD integer (half-up). */
export function roundTwd(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value + Number.EPSILON);
}

/** Clamp finite numbers; non-finite → fallback. */
export function safeNumber(value: unknown, fallback = 0): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return n;
}

export function clampNonNegative(value: number): number {
  return Math.max(0, safeNumber(value, 0));
}

export function ratingMetaOf(rating: CalcRating): CalcRatingMeta {
  return RATING_META[rating];
}
