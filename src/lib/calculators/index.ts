export * from "@/lib/calculators/types";
export * from "@/lib/calculators/shopping";
export * from "@/lib/calculators/sidehustle";
export * from "@/lib/calculators/subscription";
export * from "@/lib/calculators/examples";

import {
  calculateShopping,
  normalizeShoppingInput,
  type ShoppingInput,
  type ShoppingResult,
} from "@/lib/calculators/shopping";
import {
  calculateSidehustle,
  normalizeSidehustleInput,
  type SidehustleInput,
  type SidehustleResult,
} from "@/lib/calculators/sidehustle";
import {
  calculateSubscription,
  normalizeSubscriptionInput,
  type SubscriptionInput,
  type SubscriptionResult,
} from "@/lib/calculators/subscription";
import type { CalculatorKind } from "@/lib/calculators/types";

export type AnyCalcInput = ShoppingInput | SidehustleInput | SubscriptionInput;
export type AnyCalcResult = ShoppingResult | SidehustleResult | SubscriptionResult;

export function runCalculator(
  kind: CalculatorKind,
  input: Partial<AnyCalcInput>
): AnyCalcResult {
  switch (kind) {
    case "shopping":
      return calculateShopping(normalizeShoppingInput(input as Partial<ShoppingInput>));
    case "sidehustle":
      return calculateSidehustle(
        normalizeSidehustleInput(input as Partial<SidehustleInput>)
      );
    case "subscription":
      return calculateSubscription(
        normalizeSubscriptionInput(input as Partial<SubscriptionInput>)
      );
    default: {
      const _exhaustive: never = kind;
      return _exhaustive;
    }
  }
}
