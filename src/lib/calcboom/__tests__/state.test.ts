import { describe, expect, it } from "vitest";
import {
  defaultCalcboomDraft,
  draftToPath,
  draftToSearchParams,
  parseDraftFromSearchParams,
  sanitizeCalcboomReturnPath,
} from "@/lib/calcboom/state";
import { CALCBOOM_BASE_PATH } from "@/lib/calcboom/constants";

describe("calcboom state sync", () => {
  it("round-trips shopping draft via search params", () => {
    const draft = defaultCalcboomDraft();
    draft.kind = "shopping";
    draft.shopping = {
      price: 32900,
      feePercent: 8,
      shipping: 1200,
      giftValue: 900,
      lifespanMonths: 36,
    };
    const params = draftToSearchParams(draft);
    const parsed = parseDraftFromSearchParams(params);
    expect(parsed.kind).toBe("shopping");
    expect(parsed.shopping).toEqual(draft.shopping);
  });

  it("round-trips sidehustle and subscription", () => {
    const base = defaultCalcboomDraft();
    base.kind = "sidehustle";
    base.sidehustle = {
      startupCost: 8000,
      revenuePerDeal: 680,
      materialCost: 260,
      monthlyFixed: 1500,
      weeklyHours: 10,
    };
    expect(parseDraftFromSearchParams(draftToSearchParams(base)).sidehustle).toEqual(
      base.sidehustle
    );

    base.kind = "subscription";
    base.subscription = {
      monthlyFee: 620,
      yearlyFee: 0,
      weeklyUses: 4,
      earlyTerminateFee: 0,
      alternativePerUse: 30,
    };
    expect(
      parseDraftFromSearchParams(draftToSearchParams(base)).subscription
    ).toEqual(base.subscription);
  });

  it("builds shareable path under /calcboom", () => {
    const path = draftToPath(defaultCalcboomDraft());
    expect(path.startsWith(`${CALCBOOM_BASE_PATH}?`)).toBe(true);
    expect(path).toContain("k=shopping");
  });

  it("sanitizes ECPay return path and forces paid=pending", () => {
    const ok = sanitizeCalcboomReturnPath(
      "/calcboom?k=shopping&price=1000&fee=5&ship=0&gift=0&life=12"
    );
    expect(ok.startsWith("/calcboom?")).toBe(true);
    expect(ok).toContain("paid=pending");
    expect(ok).toContain("price=1000");

    expect(sanitizeCalcboomReturnPath("https://evil.example/hack")).toBe(
      `${CALCBOOM_BASE_PATH}?paid=pending`
    );
    expect(sanitizeCalcboomReturnPath("/dashboard")).toBe(
      `${CALCBOOM_BASE_PATH}?paid=pending`
    );
  });

  it("clamps garbage numeric params", () => {
    const params = new URLSearchParams(
      "k=shopping&price=-9&fee=abc&ship=&gift=999999&life=0"
    );
    const parsed = parseDraftFromSearchParams(params);
    expect(parsed.shopping.price).toBe(0);
    expect(parsed.shopping.lifespanMonths).toBeGreaterThanOrEqual(1);
  });
});
