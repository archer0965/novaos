import { describe, expect, it } from "vitest";
import { SIDEHUSTLE_EXAMPLE } from "@/lib/calculators/examples";
import {
  calculateSidehustle,
  normalizeSidehustleInput,
} from "@/lib/calculators/sidehustle";

describe("calculateSidehustle", () => {
  it("computes Threads stall example", () => {
    const result = calculateSidehustle(SIDEHUSTLE_EXAMPLE.input);
    expect(result.contributionPerDeal).toBe(420);
    expect(result.breakEvenDealsPerMonth).toBe(Math.ceil(1500 / 420));
    expect(result.paybackDeals).toBe(Math.ceil(8000 / 420));
    expect(result.monthlyHours).toBeGreaterThan(0);
    expect(result.tips).toHaveLength(3);
    expect(Number.isFinite(result.realHourly)).toBe(true);
  });

  it("handles zero contribution as trap", () => {
    const result = calculateSidehustle({
      startupCost: 1000,
      revenuePerDeal: 100,
      materialCost: 120,
      monthlyFixed: 500,
      weeklyHours: 5,
    });
    expect(result.contributionPerDeal).toBe(0);
    expect(result.breakEvenDealsPerMonth).toBeNull();
    expect(result.rating).toBe("trap");
  });

  it("handles zero weekly hours without dividing by zero", () => {
    const result = calculateSidehustle(
      normalizeSidehustleInput({
        startupCost: 0,
        revenuePerDeal: 500,
        materialCost: 100,
        monthlyFixed: 0,
        weeklyHours: 0,
      })
    );
    expect(result.monthlyHours).toBe(0);
    expect(Number.isFinite(result.realHourly)).toBe(true);
  });

  it("clamps negative inputs", () => {
    const result = calculateSidehustle(
      normalizeSidehustleInput({
        startupCost: -1,
        revenuePerDeal: -2,
        materialCost: -3,
        monthlyFixed: -4,
        weeklyHours: -5,
      })
    );
    expect(result.contributionPerDeal).toBe(0);
    expect(result.realHourly).toBe(0);
  });
});
