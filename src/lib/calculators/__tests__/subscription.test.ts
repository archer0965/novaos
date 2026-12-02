import { describe, expect, it } from "vitest";
import { SUBSCRIPTION_EXAMPLE } from "@/lib/calculators/examples";
import {
  calculateSubscription,
  normalizeSubscriptionInput,
} from "@/lib/calculators/subscription";

describe("calculateSubscription", () => {
  it("computes ChatGPT example annual and per-use cost", () => {
    const result = calculateSubscription(SUBSCRIPTION_EXAMPLE.input);
    expect(result.annualCost).toBe(620 * 12);
    expect(result.costPerUse).toBe(Math.round((620 * 12) / (4 * 52)));
    expect(result.tips).toHaveLength(3);
  });

  it("prefers yearly fee when provided", () => {
    const result = calculateSubscription({
      monthlyFee: 999,
      yearlyFee: 6000,
      weeklyUses: 5,
      earlyTerminateFee: 0,
      alternativePerUse: 40,
    });
    expect(result.annualCost).toBe(6000);
  });

  it("marks unused subscriptions as trap", () => {
    const result = calculateSubscription({
      monthlyFee: 390,
      yearlyFee: 0,
      weeklyUses: 0,
      earlyTerminateFee: 500,
      alternativePerUse: 50,
    });
    expect(result.rating).toBe("trap");
    expect(result.costPerUse).toBe(390 * 12);
  });

  it("rates heavy usage cheaper than alternatives as good", () => {
    const result = calculateSubscription({
      monthlyFee: 300,
      yearlyFee: 0,
      weeklyUses: 10,
      earlyTerminateFee: 0,
      alternativePerUse: 80,
    });
    expect(result.savingsVsAlternative).toBeGreaterThan(0);
    expect(result.rating).toBe("good");
  });

  it("normalizes invalid numbers", () => {
    const result = calculateSubscription(
      normalizeSubscriptionInput({
        monthlyFee: Number.NaN,
        yearlyFee: Number.POSITIVE_INFINITY,
        weeklyUses: -1,
        earlyTerminateFee: undefined,
        alternativePerUse: "x" as unknown as number,
      })
    );
    expect(result.annualCost).toBe(0);
    expect(result.costPerUse).toBe(0);
  });
});
