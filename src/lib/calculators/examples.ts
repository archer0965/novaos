import type { ShoppingInput } from "@/lib/calculators/shopping";
import type { SidehustleInput } from "@/lib/calculators/sidehustle";
import type { SubscriptionInput } from "@/lib/calculators/subscription";
import type { CalculatorKind } from "@/lib/calculators/types";

export type CalcExample<T> = {
  id: string;
  label: string;
  blurb: string;
  input: T;
};

export const SHOPPING_EXAMPLE: CalcExample<ShoppingInput> = {
  id: "iphone16-proxy",
  label: "iPhone 16 代購分期",
  blurb: "海外代購＋手續費＋運關的真實入手價",
  input: {
    price: 32900,
    feePercent: 8,
    shipping: 1200,
    giftValue: 900,
    lifespanMonths: 36,
  },
};

export const SIDEHUSTLE_EXAMPLE: CalcExample<SidehustleInput> = {
  id: "threads-stall",
  label: "Threads 攤販",
  blurb: "串文接單＋備料私訊後的真實時薪",
  input: {
    startupCost: 8000,
    revenuePerDeal: 680,
    materialCost: 260,
    monthlyFixed: 1500,
    weeklyHours: 10,
  },
};

export const SUBSCRIPTION_EXAMPLE: CalcExample<SubscriptionInput> = {
  id: "chatgpt-plus",
  label: "ChatGPT 訂閱",
  blurb: "月費換成每次真正用到的成本",
  input: {
    monthlyFee: 620,
    yearlyFee: 0,
    weeklyUses: 4,
    earlyTerminateFee: 0,
    alternativePerUse: 30,
  },
};

export const CALC_EXAMPLES: Record<
  CalculatorKind,
  CalcExample<ShoppingInput | SidehustleInput | SubscriptionInput>
> = {
  shopping: SHOPPING_EXAMPLE,
  sidehustle: SIDEHUSTLE_EXAMPLE,
  subscription: SUBSCRIPTION_EXAMPLE,
};
