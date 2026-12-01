import {
  clampNonNegative,
  ratingMetaOf,
  roundTwd,
  safeNumber,
  type CalculatorResultBase,
  type CalcRating,
} from "@/lib/calculators/types";

export type ShoppingInput = {
  /** 商品原價 */
  price: number;
  /** 手續費 (%) */
  feePercent: number;
  /** 運費／關稅 */
  shipping: number;
  /** 贈品價值 */
  giftValue: number;
  /** 預估使用壽命（月） */
  lifespanMonths: number;
};

export type ShoppingResult = CalculatorResultBase & {
  kind: "shopping";
  feeAmount: number;
  totalCost: number;
  monthlyCost: number;
  giftOffset: number;
  costVsListRatio: number;
};

function buildTips(input: ShoppingInput, result: Omit<ShoppingResult, "tips" | "freeTipCount">): [string, string, string] {
  const tips: string[] = [];

  if (input.feePercent >= 10) {
    tips.push(
      `手續費 ${input.feePercent}% 約 NT$${result.feeAmount}，代購加價超過一成時，先比對官網／雙幣卡直購。`
    );
  } else if (input.shipping >= input.price * 0.2 && input.price > 0) {
    tips.push(
      `運費／關稅 NT$${result.giftOffset >= 0 ? roundTwd(input.shipping) : roundTwd(input.shipping)} 已佔原價約 ${Math.round((input.shipping / input.price) * 100)}%，可等免運檔期或合併包裹。`
    );
  } else {
    tips.push(
      `入手總成本 NT$${result.totalCost}（含手續費與運關），下單前用這個數字當心理錨點，不要只看標價。`
    );
  }

  if (input.lifespanMonths < 6) {
    tips.push(
      `預估只用 ${input.lifespanMonths} 個月，月均 NT$${result.monthlyCost}；短命消耗品很容易「看起來便宜、用起來貴」。`
    );
  } else if (input.lifespanMonths >= 24 && result.rating === "good") {
    tips.push(
      `壽命拉到 ${input.lifespanMonths} 個月，月均只要 NT$${result.monthlyCost}——長線使用才是代購／分期真正划算的關鍵。`
    );
  } else {
    tips.push(
      `把總成本攤 ${input.lifespanMonths} 個月＝每月 NT$${result.monthlyCost}；若你會三心二意換機，實際月均會再往上暴衝。`
    );
  }

  if (input.giftValue > 0 && input.giftValue >= input.price * 0.15) {
    tips.push(
      `贈品「號稱」值 NT$${roundTwd(input.giftValue)}，請用二手價／自己會不會用來打折；灌水贈品是最常見的踩坑話術。`
    );
  } else if (result.costVsListRatio > 1.25) {
    tips.push(
      `總成本已比標價高出 ${Math.round((result.costVsListRatio - 1) * 100)}%，分期或代購的「划算感」多半來自拆月數字，不是真的省。`
    );
  } else {
    tips.push(
      `若走分期，再加計利息／手續費後重算一次；零利率也要確認是否綁保險或帳管費。`
    );
  }

  return [tips[0], tips[1], tips[2]];
}

function resolveRating(input: ShoppingInput, totalCost: number, monthlyCost: number): CalcRating {
  const price = clampNonNegative(input.price);
  const ratio = price > 0 ? totalCost / price : totalCost > 0 ? 2 : 1;
  const fee = clampNonNegative(input.feePercent);
  const months = Math.max(1, clampNonNegative(input.lifespanMonths));

  let score = 0;
  if (ratio <= 1.08) score += 2;
  else if (ratio <= 1.2) score += 1;
  else if (ratio > 1.35) score -= 2;
  else score -= 1;

  if (fee <= 5) score += 1;
  else if (fee >= 12) score -= 2;
  else if (fee >= 8) score -= 1;

  if (months >= 24) score += 1;
  else if (months < 6) score -= 2;
  else if (months < 12) score -= 1;

  if (monthlyCost > 0 && price > 0 && monthlyCost > price * 0.12) score -= 1;

  if (score >= 2) return "good";
  if (score <= -2) return "trap";
  return "caution";
}

/**
 * 網購／代購／分期划算度
 * 總成本 = 原價×(1+手續費%) + 運關 − 贈品價值（不低於 0）
 */
export function calculateShopping(raw: ShoppingInput): ShoppingResult {
  const price = clampNonNegative(raw.price);
  const feePercent = clampNonNegative(raw.feePercent);
  const shipping = clampNonNegative(raw.shipping);
  const giftValue = clampNonNegative(raw.giftValue);
  const lifespanMonths = Math.max(1, Math.floor(clampNonNegative(raw.lifespanMonths) || 1));

  const feeAmount = roundTwd((price * feePercent) / 100);
  const preGift = price + feeAmount + shipping;
  const giftOffset = Math.min(giftValue, preGift);
  const totalCost = roundTwd(Math.max(0, preGift - giftOffset));
  const monthlyCost = roundTwd(totalCost / lifespanMonths);
  const costVsListRatio =
    price > 0 ? totalCost / price : totalCost > 0 ? Number.POSITIVE_INFINITY : 1;

  const input: ShoppingInput = {
    price,
    feePercent,
    shipping,
    giftValue,
    lifespanMonths,
  };

  const rating = resolveRating(input, totalCost, monthlyCost);
  const ratingMeta = ratingMetaOf(rating);

  const base = {
    kind: "shopping" as const,
    rating,
    ratingMeta,
    headline:
      rating === "good"
        ? `月均只要 NT$${monthlyCost}，長線看起來站得住`
        : rating === "trap"
          ? `總成本 NT$${totalCost}，坑感已經大於爽感`
          : `總成本 NT$${totalCost}，再確認壽命與隱藏費用`,
    feeAmount,
    totalCost,
    monthlyCost,
    giftOffset: roundTwd(giftOffset),
    costVsListRatio: Number.isFinite(costVsListRatio)
      ? Math.round(costVsListRatio * 1000) / 1000
      : 99,
  };

  return {
    ...base,
    tips: buildTips(input, base),
    freeTipCount: 1,
  };
}

export function normalizeShoppingInput(raw: Partial<ShoppingInput>): ShoppingInput {
  return {
    price: clampNonNegative(safeNumber(raw.price, 0)),
    feePercent: clampNonNegative(safeNumber(raw.feePercent, 0)),
    shipping: clampNonNegative(safeNumber(raw.shipping, 0)),
    giftValue: clampNonNegative(safeNumber(raw.giftValue, 0)),
    lifespanMonths: Math.max(1, Math.floor(clampNonNegative(safeNumber(raw.lifespanMonths, 12)) || 1)),
  };
}
