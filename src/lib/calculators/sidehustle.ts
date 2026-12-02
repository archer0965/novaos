import {
  clampNonNegative,
  ratingMetaOf,
  roundTwd,
  safeNumber,
  type CalculatorResultBase,
  type CalcRating,
} from "@/lib/calculators/types";

export type SidehustleInput = {
  /** 啟動成本 */
  startupCost: number;
  /** 單筆營業額 */
  revenuePerDeal: number;
  /** 料工成本 */
  materialCost: number;
  /** 每月固定支出 */
  monthlyFixed: number;
  /** 每週耗時（含備料溝通） */
  weeklyHours: number;
};

export type SidehustleResult = CalculatorResultBase & {
  kind: "sidehustle";
  contributionPerDeal: number;
  monthlyHours: number;
  /** 假設每週成交 1 筆時的真實時薪 */
  realHourly: number;
  breakEvenDealsPerMonth: number | null;
  paybackDeals: number | null;
  paybackMonthsAtOnePerWeek: number | null;
};

const WEEKS_PER_MONTH = 52 / 12;

function buildTips(
  input: SidehustleInput,
  result: Omit<SidehustleResult, "tips" | "freeTipCount">
): [string, string, string] {
  const tips: string[] = [];

  if (result.contributionPerDeal <= 0) {
    tips.push(
      `單筆貢獻毛利 ≤ 0（營業額 NT$${roundTwd(input.revenuePerDeal)} − 料工 NT$${roundTwd(input.materialCost)}），再忙也是在做白工。`
    );
  } else {
    tips.push(
      `扣掉料工後單筆只剩 NT$${result.contributionPerDeal}；談價時先守住這個底線，不要被「曝光機會」洗腦。`
    );
  }

  if (result.realHourly < 190) {
    tips.push(
      `以每週 1 單估算，真實時薪約 NT$${result.realHourly}，低於基本工資水準——隱形備料／私訊時間正在吃掉利潤。`
    );
  } else if (result.realHourly < 400) {
    tips.push(
      `真實時薪約 NT$${result.realHourly}/hr（含備料溝通）。若還要自己跑腿寄件，實際數字還會再往下掉。`
    );
  } else {
    tips.push(
      `真實時薪約 NT$${result.realHourly}/hr，看起來不錯；記得把售後、壞帳與平台抽成再扣一次。`
    );
  }

  if (result.breakEvenDealsPerMonth == null) {
    tips.push(
      `固定支出 NT$${roundTwd(input.monthlyFixed)} 在毛利為負時永遠回不了本，先砍成本或漲價再談規模。`
    );
  } else if (result.paybackMonthsAtOnePerWeek != null && result.paybackMonthsAtOnePerWeek > 12) {
    tips.push(
      `啟動成本要 ${result.paybackDeals} 單才回本（每週 1 單約 ${result.paybackMonthsAtOnePerWeek} 個月），期間現金流壓力很大。`
    );
  } else {
    tips.push(
      `每月至少 ${result.breakEvenDealsPerMonth} 單才打平固定支出；回本單量 ${result.paybackDeals ?? "—"}，別把「有在賣」當成「有在賺」。`
    );
  }

  return [tips[0], tips[1], tips[2]];
}

function resolveRating(realHourly: number, contribution: number, paybackMonths: number | null): CalcRating {
  if (contribution <= 0) return "trap";
  if (realHourly < 183) return "trap";
  if (realHourly < 350 || (paybackMonths != null && paybackMonths > 18)) return "caution";
  if (realHourly >= 500 && (paybackMonths == null || paybackMonths <= 9)) return "good";
  if (realHourly >= 400) return "good";
  return "caution";
}

/**
 * 副業／接案／擺攤真實時薪
 * 假設節奏：每週成交 1 筆（可作為產能下限錨點），啟動成本分 6 個月攤提。
 */
export function calculateSidehustle(raw: SidehustleInput): SidehustleResult {
  const startupCost = clampNonNegative(raw.startupCost);
  const revenuePerDeal = clampNonNegative(raw.revenuePerDeal);
  const materialCost = clampNonNegative(raw.materialCost);
  const monthlyFixed = clampNonNegative(raw.monthlyFixed);
  const weeklyHours = clampNonNegative(raw.weeklyHours);

  const contributionPerDeal = roundTwd(revenuePerDeal - materialCost);
  const monthlyHours = Math.round(weeklyHours * WEEKS_PER_MONTH * 10) / 10;
  const dealsPerMonth = WEEKS_PER_MONTH; // 每週 1 單
  const startupAmortMonthly = startupCost / 6;
  const monthlyNet =
    contributionPerDeal * dealsPerMonth - monthlyFixed - startupAmortMonthly;
  const realHourly =
    monthlyHours > 0 ? roundTwd(monthlyNet / monthlyHours) : contributionPerDeal > 0 ? 0 : 0;

  const breakEvenDealsPerMonth =
    contributionPerDeal > 0
      ? Math.max(1, Math.ceil(monthlyFixed / contributionPerDeal))
      : null;

  const paybackDeals =
    contributionPerDeal > 0
      ? Math.max(1, Math.ceil(startupCost / contributionPerDeal))
      : null;

  const paybackMonthsAtOnePerWeek =
    paybackDeals != null ? Math.round((paybackDeals / dealsPerMonth) * 10) / 10 : null;

  const input: SidehustleInput = {
    startupCost,
    revenuePerDeal,
    materialCost,
    monthlyFixed,
    weeklyHours,
  };

  const rating = resolveRating(realHourly, contributionPerDeal, paybackMonthsAtOnePerWeek);
  const ratingMeta = ratingMetaOf(rating);

  const base = {
    kind: "sidehustle" as const,
    rating,
    ratingMeta,
    headline:
      rating === "good"
        ? `真實時薪約 NT$${realHourly}，這攤有機會`
        : rating === "trap"
          ? `真實時薪約 NT$${realHourly}，時間正在被免費徵收`
          : `真實時薪約 NT$${realHourly}，先優化單價或工時`,
    contributionPerDeal: Math.max(0, contributionPerDeal),
    monthlyHours,
    realHourly,
    breakEvenDealsPerMonth,
    paybackDeals,
    paybackMonthsAtOnePerWeek,
  };

  return {
    ...base,
    tips: buildTips(input, base),
    freeTipCount: 1,
  };
}

export function normalizeSidehustleInput(raw: Partial<SidehustleInput>): SidehustleInput {
  return {
    startupCost: clampNonNegative(safeNumber(raw.startupCost, 0)),
    revenuePerDeal: clampNonNegative(safeNumber(raw.revenuePerDeal, 0)),
    materialCost: clampNonNegative(safeNumber(raw.materialCost, 0)),
    monthlyFixed: clampNonNegative(safeNumber(raw.monthlyFixed, 0)),
    weeklyHours: clampNonNegative(safeNumber(raw.weeklyHours, 0)),
  };
}
