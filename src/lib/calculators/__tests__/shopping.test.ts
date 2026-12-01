import { describe, expect, it } from "vitest";
import { calculateShopping, normalizeShoppingInput } from "@/lib/calculators/shopping";
import { SHOPPING_EXAMPLE } from "@/lib/calculators/examples";
import { roundTwd } from "@/lib/calculators/types";

describe("roundTwd", () => {
  it("rounds half up to nearest integer", () => {
    expect(roundTwd(10.4)).toBe(10);
    expect(roundTwd(10.5)).toBe(11);
    expect(roundTwd(10.6)).toBe(11);
  });

  it("guards non-finite values", () => {
    expect(roundTwd(Number.NaN)).toBe(0);
    expect(roundTwd(Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe("calculateShopping", () => {
  it("computes iPhone proxy example totals", () => {
    const result = calculateShopping(SHOPPING_EXAMPLE.input);
    // 32900 * 8% = 2632; +1200 -900 = 35832
    expect(result.feeAmount).toBe(2632);
    expect(result.totalCost).toBe(35832);
    expect(result.monthlyCost).toBe(roundTwd(35832 / 36));
    expect(result.tips).toHaveLength(3);
    expect(["good", "caution", "trap"]).toContain(result.rating);
  });

  it("clamps negative and empty lifespan", () => {
    const result = calculateShopping(
      normalizeShoppingInput({
        price: -100,
        feePercent: -5,
        shipping: -1,
        giftValue: 50,
        lifespanMonths: 0,
      })
    );
    expect(result.totalCost).toBe(0);
    expect(result.monthlyCost).toBe(0);
  });

  it("never lets gift value drive total below zero", () => {
    const result = calculateShopping({
      price: 1000,
      feePercent: 0,
      shipping: 0,
      giftValue: 5000,
      lifespanMonths: 12,
    });
    expect(result.totalCost).toBe(0);
    expect(result.giftOffset).toBe(1000);
  });

  it("flags high fee short-lifespan as trap-leaning", () => {
    const result = calculateShopping({
      price: 10000,
      feePercent: 20,
      shipping: 3000,
      giftValue: 0,
      lifespanMonths: 3,
    });
    expect(result.rating).toBe("trap");
    expect(result.totalCost).toBe(15000);
  });

  it("rates long-life low-fee purchases favourably", () => {
    const result = calculateShopping({
      price: 12000,
      feePercent: 2,
      shipping: 0,
      giftValue: 500,
      lifespanMonths: 36,
    });
    expect(result.rating).toBe("good");
  });
});
