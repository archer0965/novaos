import {
  clampNonNegative,
  ratingMetaOf,
  roundTwd,
  safeNumber,
  type CalculatorResultBase,
  type CalcRating,
} from "@/lib/calculators/types";

export type SubscriptionInput = {
  /** 月費（0 表示主要走年費） */
  monthlyFee: number;
  /** 年費（若 > 0 優先用年費估算年度成本） */
  yearlyFee: number;
  /** 每週使用次數 */
  weeklyUses: number;
  /** 綁約違約金 */
  earlyTerminateFee: number;
  /** 單次替代消費金額 */
  alternativePerUse: number;
};

export type SubscriptionResult = CalculatorResultBase & {
  kind: "subscription";
  annualCost: number;
  costPerUse: number;
  alternativeAnnual: number;
  savingsVsAlternative: number;
  breakEvenUsesPerWeek: number | null;
};

function resolveAnnualCost(monthlyFee: number, yearlyFee: number): number {
  if (yearlyFee > 0) return roundTwd(yearlyFee);
  return roundTwd(monthlyFee * 12);
}

function buildTips(
  input: SubscriptionInput,
  result: Omit<SubscriptionResult, "tips" | "freeTipCount">
): [string, string, string] {
  const tips: string[] = [];

  tips.push(
    `一年下來會燒掉 NT$${result.annualCost}；單次使用真實成本約 NT$${result.costPerUse}。`
  );

  if (input.weeklyUses < 1) {
    tips.push(
      `每週使用不到 1 次，訂閱很容易變成「安慰自己有會員」的月光族稅。`
    );
  } else if (result.breakEvenUsesPerWeek != null && input.weeklyUses < result.breakEvenUsesPerWeek) {
    tips.push(
      `要贏過單次消費，每週至少要用約 ${result.breakEvenUsesPerWeek} 次；你現在 ${input.weeklyUses} 次，還差一截。`
    );
  } else {
    tips.push(
      `相較單次替代消費，全年可差 NT$${Math.abs(result.savingsVsAlternative)}——正數是真省，負數是會員稅。`
    );
  }

  if (input.earlyTerminateFee > 0) {
    tips.push(
      `綁約違約金 NT$${roundTwd(input.earlyTerminateFee)} 會鎖住你的退出權；試用結束前記得設日曆提醒取消。`
    );
  } else if (result.costPerUse > input.alternativePerUse && input.alternativePerUse > 0) {
    tips.push(
      `單次用起來比「用多少買多少」更貴，先暫停自動續扣，改成需要再開。`
    );
  } else {
    tips.push(
      `年度方案通常較月繳便宜，但前提是你真的會用滿；否則月繳＋隨時取消更靈活。`
    );
  }

  return [tips[0], tips[1], tips[2]];
}

function resolveRating(
  costPerUse: number,
  alternative: number,
  weeklyUses: number,
  savings: number
): CalcRating {
  if (weeklyUses <= 0) return "trap";
  if (alternative <= 0) {
    if (costPerUse <= 20 && weeklyUses >= 3) return "good";
    if (costPerUse >= 80) return "trap";
    return "caution";
  }
  const ratio = costPerUse / alternative;
  if (ratio <= 0.7 && savings > 0) return "good";
  if (ratio >= 1.25 || savings < -alternative * 12) return "trap";
  return "caution";
}

/**
 * 訂閱／會員／年度隱形成本
 */
export function calculateSubscription(raw: SubscriptionInput): SubscriptionResult {
  const monthlyFee = clampNonNegative(raw.monthlyFee);
  const yearlyFee = clampNonNegative(raw.yearlyFee);
  const weeklyUses = clampNonNegative(raw.weeklyUses);
  const earlyTerminateFee = clampNonNegative(raw.earlyTerminateFee);
  const alternativePerUse = clampNonNegative(raw.alternativePerUse);

  const annualCost = resolveAnnualCost(monthlyFee, yearlyFee);
  const usesPerYear = weeklyUses * 52;
  const costPerUse = usesPerYear > 0 ? roundTwd(annualCost / usesPerYear) : annualCost;
  const alternativeAnnual = roundTwd(alternativePerUse * usesPerYear);
  const savingsVsAlternative = roundTwd(alternativeAnnual - annualCost);

  const breakEvenUsesPerWeek =
    alternativePerUse > 0
      ? Math.round((annualCost / (alternativePerUse * 52)) * 100) / 100
      : null;

  const input: SubscriptionInput = {
    monthlyFee,
    yearlyFee,
    weeklyUses,
    earlyTerminateFee,
    alternativePerUse,
  };

  const rating = resolveRating(
    costPerUse,
    alternativePerUse,
    weeklyUses,
    savingsVsAlternative
  );
  const ratingMeta = ratingMetaOf(rating);

  const base = {
    kind: "subscription" as const,
    rating,
    ratingMeta,
    headline:
      rating === "good"
        ? `單次只要 NT$${costPerUse}，會員有賺到`
        : rating === "trap"
          ? `單次等同 NT$${costPerUse}，這會員稅很痛`
          : `年度 NT$${annualCost}，用量決定你是贏家還是冤大頭`,
    annualCost,
    costPerUse,
    alternativeAnnual,
    savingsVsAlternative,
    breakEvenUsesPerWeek,
  };

  return {
    ...base,
    tips: buildTips(input, base),
    freeTipCount: 1,
  };
}

export function normalizeSubscriptionInput(
  raw: Partial<SubscriptionInput>
): SubscriptionInput {
  return {
    monthlyFee: clampNonNegative(safeNumber(raw.monthlyFee, 0)),
    yearlyFee: clampNonNegative(safeNumber(raw.yearlyFee, 0)),
    weeklyUses: clampNonNegative(safeNumber(raw.weeklyUses, 0)),
    earlyTerminateFee: clampNonNegative(safeNumber(raw.earlyTerminateFee, 0)),
    alternativePerUse: clampNonNegative(safeNumber(raw.alternativePerUse, 0)),
  };
}
