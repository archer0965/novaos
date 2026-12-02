import { describe, expect, it } from "vitest";
import { SHOPPING_EXAMPLE, SIDEHUSTLE_EXAMPLE, SUBSCRIPTION_EXAMPLE } from "@/lib/calculators/examples";
import { buildActionChecklist } from "@/lib/calcboom/actions";
import {
  buildSensitivityReport,
  shoppingMaxGoodFeePercent,
  sidehustleMinRevenueForHourly,
  subscriptionBreakEvenUses,
} from "@/lib/calcboom/sensitivity";
import { calculateShopping, calculateSidehustle } from "@/lib/calculators";

describe("calcboom sensitivity + actions", () => {
  it("builds shopping sensitivity with threshold and 3 rows", () => {
    const report = buildSensitivityReport(
      "shopping",
      SHOPPING_EXAMPLE.input
    );
    expect(report.rows).toHaveLength(3);
    expect(report.threshold.length).toBeGreaterThan(8);
    expect(shoppingMaxGoodFeePercent(SHOPPING_EXAMPLE.input)).not.toBeUndefined();
  });

  it("finds sidehustle revenue floor for target hourly", () => {
    const minRev = sidehustleMinRevenueForHourly(SIDEHUSTLE_EXAMPLE.input, 190);
    expect(minRev).toBeTypeOf("number");
    if (minRev != null) {
      const r = calculateSidehustle({
        ...SIDEHUSTLE_EXAMPLE.input,
        revenuePerDeal: minRev,
      });
      expect(r.realHourly).toBeGreaterThanOrEqual(190);
    }
  });

  it("exposes subscription break-even uses", () => {
    const be = subscriptionBreakEvenUses(SUBSCRIPTION_EXAMPLE.input);
    expect(be).toBeTypeOf("number");
    const report = buildSensitivityReport(
      "subscription",
      SUBSCRIPTION_EXAMPLE.input
    );
    expect(report.rows.length).toBe(3);
  });

  it("returns three actionable checklist items", () => {
    const shopping = calculateShopping(SHOPPING_EXAMPLE.input);
    const actions = buildActionChecklist("shopping", shopping);
    expect(actions).toHaveLength(3);
    expect(actions[0].length).toBeGreaterThan(6);
  });
});
