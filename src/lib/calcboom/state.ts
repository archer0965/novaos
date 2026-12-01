/**
 * CalcBoom 計算狀態：URL 參數 ↔ sessionStorage 雙向同步。
 * 登入／綠界回跳用 resolveAuthNext 可保留的相對路徑（含 query）。
 */
import {
  normalizeShoppingInput,
  type ShoppingInput,
} from "@/lib/calculators/shopping";
import {
  normalizeSidehustleInput,
  type SidehustleInput,
} from "@/lib/calculators/sidehustle";
import {
  normalizeSubscriptionInput,
  type SubscriptionInput,
} from "@/lib/calculators/subscription";
import type { CalculatorKind } from "@/lib/calculators/types";
import { CALC_EXAMPLES } from "@/lib/calculators/examples";
import { CALCBOOM_BASE_PATH } from "@/lib/calcboom/constants";
import { resolveAuthNext } from "@/lib/trusted-returns";

export const CALCBOOM_STORAGE_KEY = "novaos:calcboom:draft:v1";

export type CalcboomDraft = {
  kind: CalculatorKind;
  shopping: ShoppingInput;
  sidehustle: SidehustleInput;
  subscription: SubscriptionInput;
};

export function defaultCalcboomDraft(): CalcboomDraft {
  return {
    kind: "shopping",
    shopping: { ...(CALC_EXAMPLES.shopping.input as ShoppingInput) },
    sidehustle: { ...(CALC_EXAMPLES.sidehustle.input as SidehustleInput) },
    subscription: {
      ...(CALC_EXAMPLES.subscription.input as SubscriptionInput),
    },
  };
}

function isKind(value: string | null | undefined): value is CalculatorKind {
  return value === "shopping" || value === "sidehustle" || value === "subscription";
}

function num(raw: string | null | undefined, fallback: number): number {
  if (raw == null || raw === "") return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

/** Serialize active calculator inputs into compact shareable query params. */
export function draftToSearchParams(
  draft: CalcboomDraft,
  extras?: Record<string, string | undefined | null>
): URLSearchParams {
  const params = new URLSearchParams();
  params.set("k", draft.kind);

  if (draft.kind === "shopping") {
    const s = draft.shopping;
    params.set("price", String(s.price));
    params.set("fee", String(s.feePercent));
    params.set("ship", String(s.shipping));
    params.set("gift", String(s.giftValue));
    params.set("life", String(s.lifespanMonths));
  } else if (draft.kind === "sidehustle") {
    const s = draft.sidehustle;
    params.set("startup", String(s.startupCost));
    params.set("rev", String(s.revenuePerDeal));
    params.set("mat", String(s.materialCost));
    params.set("fixed", String(s.monthlyFixed));
    params.set("hrs", String(s.weeklyHours));
  } else {
    const s = draft.subscription;
    params.set("month", String(s.monthlyFee));
    params.set("year", String(s.yearlyFee));
    params.set("uses", String(s.weeklyUses));
    params.set("term", String(s.earlyTerminateFee));
    params.set("alt", String(s.alternativePerUse));
  }

  if (extras) {
    for (const [key, value] of Object.entries(extras)) {
      if (value == null || value === "") continue;
      if (key === "k") continue;
      params.set(key, value);
    }
  }

  return params;
}

export function draftToPath(
  draft: CalcboomDraft,
  extras?: Record<string, string | undefined | null>
): string {
  const qs = draftToSearchParams(draft, extras).toString();
  return qs ? `${CALCBOOM_BASE_PATH}?${qs}` : CALCBOOM_BASE_PATH;
}

export function parseDraftFromSearchParams(
  params: URLSearchParams | { get(name: string): string | null },
  base: CalcboomDraft = defaultCalcboomDraft()
): CalcboomDraft {
  const kindRaw = params.get("k");
  const kind = isKind(kindRaw) ? kindRaw : base.kind;

  const shopping = normalizeShoppingInput({
    price: num(params.get("price"), base.shopping.price),
    feePercent: num(params.get("fee"), base.shopping.feePercent),
    shipping: num(params.get("ship"), base.shopping.shipping),
    giftValue: num(params.get("gift"), base.shopping.giftValue),
    lifespanMonths: num(params.get("life"), base.shopping.lifespanMonths),
  });

  const sidehustle = normalizeSidehustleInput({
    startupCost: num(params.get("startup"), base.sidehustle.startupCost),
    revenuePerDeal: num(params.get("rev"), base.sidehustle.revenuePerDeal),
    materialCost: num(params.get("mat"), base.sidehustle.materialCost),
    monthlyFixed: num(params.get("fixed"), base.sidehustle.monthlyFixed),
    weeklyHours: num(params.get("hrs"), base.sidehustle.weeklyHours),
  });

  const subscription = normalizeSubscriptionInput({
    monthlyFee: num(params.get("month"), base.subscription.monthlyFee),
    yearlyFee: num(params.get("year"), base.subscription.yearlyFee),
    weeklyUses: num(params.get("uses"), base.subscription.weeklyUses),
    earlyTerminateFee: num(
      params.get("term"),
      base.subscription.earlyTerminateFee
    ),
    alternativePerUse: num(
      params.get("alt"),
      base.subscription.alternativePerUse
    ),
  });

  // If URL has kind-specific keys, prefer that kind even if k missing
  const hasShopping = params.get("price") != null || params.get("fee") != null;
  const hasSide =
    params.get("startup") != null || params.get("rev") != null;
  const hasSub = params.get("month") != null || params.get("uses") != null;
  const resolvedKind = isKind(kindRaw)
    ? kindRaw
    : hasShopping
      ? "shopping"
      : hasSide
        ? "sidehustle"
        : hasSub
          ? "subscription"
          : kind;

  return {
    kind: resolvedKind,
    shopping,
    sidehustle,
    subscription,
  };
}

export function hasCalcboomStateParams(
  params: URLSearchParams | { get(name: string): string | null }
): boolean {
  return Boolean(
    params.get("k") ||
      params.get("price") ||
      params.get("startup") ||
      params.get("month") ||
      params.get("rev") ||
      params.get("uses")
  );
}

export function saveDraftToSession(draft: CalcboomDraft): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(CALCBOOM_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // quota / private mode — ignore
  }
}

export function loadDraftFromSession(): CalcboomDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(CALCBOOM_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CalcboomDraft>;
    if (!parsed || typeof parsed !== "object") return null;
    const base = defaultCalcboomDraft();
    return {
      kind: isKind(parsed.kind as string) ? (parsed.kind as CalculatorKind) : base.kind,
      shopping: normalizeShoppingInput(parsed.shopping || base.shopping),
      sidehustle: normalizeSidehustleInput(parsed.sidehustle || base.sidehustle),
      subscription: normalizeSubscriptionInput(
        parsed.subscription || base.subscription
      ),
    };
  } catch {
    return null;
  }
}

/** Login / signup return URL that keeps the current calc query intact. */
export function calcboomAuthHref(
  draft: CalcboomDraft,
  mode: "login" | "signup" = "login"
): string {
  const path = draftToPath(draft);
  const next = resolveAuthNext(path, CALCBOOM_BASE_PATH);
  return `/${mode}?next=${encodeURIComponent(next)}`;
}

/** Absolute share URL for the current draft (browser origin when available). */
export function calcboomShareUrl(
  draft: CalcboomDraft,
  origin?: string
): string {
  const path = draftToPath(draft);
  if (origin) return `${origin.replace(/\/$/, "")}${path}`;
  if (typeof window !== "undefined") {
    return `${window.location.origin}${path}`;
  }
  return `https://paycheck.com.de${path}`;
}

/** Sanitize client-back path for ECPay (must stay under /calcboom). */
export function sanitizeCalcboomReturnPath(raw: unknown): string {
  if (typeof raw !== "string" || !raw.trim()) {
    return `${CALCBOOM_BASE_PATH}?paid=pending`;
  }
  let path = raw.trim();
  try {
    path = decodeURIComponent(path);
  } catch {
    return `${CALCBOOM_BASE_PATH}?paid=pending`;
  }
  if (!path.startsWith(CALCBOOM_BASE_PATH)) {
    return `${CALCBOOM_BASE_PATH}?paid=pending`;
  }
  if (path.startsWith("//") || path.includes("://")) {
    return `${CALCBOOM_BASE_PATH}?paid=pending`;
  }
  const url = new URL(path, "https://paycheck.com.de");
  if (!url.pathname.startsWith(CALCBOOM_BASE_PATH)) {
    return `${CALCBOOM_BASE_PATH}?paid=pending`;
  }
  url.searchParams.set("paid", "pending");
  const qs = url.searchParams.toString();
  return qs ? `${url.pathname}?${qs}` : `${url.pathname}?paid=pending`;
}
