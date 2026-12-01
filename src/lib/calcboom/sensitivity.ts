import {
  calculateShopping,
  type ShoppingInput,
  type ShoppingResult,
} from "@/lib/calculators/shopping";
import {
  calculateSidehustle,
  type SidehustleInput,
  type SidehustleResult,
} from "@/lib/calculators/sidehustle";
import {
  calculateSubscription,
  type SubscriptionInput,
  type SubscriptionResult,
} from "@/lib/calculators/subscription";
import type { CalculatorKind, CalcRating } from "@/lib/calculators/types";
import { RATING_META } from "@/lib/calculators/types";

export type SensitivityRow = {
  label: string;
  baseline: string;
  downside: string;
  upside: string;
  insight: string;
};

export type SensitivityReport = {
  kind: CalculatorKind;
  threshold: string;
  rows: SensitivityRow[];
};

function ratingLabel(rating: CalcRating): string {
  const meta = RATING_META[rating];
  return `${meta.emoji}${meta.label}`;
}

function shoppingSensitivity(input: ShoppingInput): SensitivityReport {
  const base = calculateShopping(input);
  const feeDown = calculateShopping({
    ...input,
    feePercent: Math.max(0, input.feePercent - 2),
  });
  const feeUp = calculateShopping({
    ...input,
    feePercent: input.feePercent + 2,
  });
  const lifeDown = calculateShopping({
    ...input,
    lifespanMonths: Math.max(1, input.lifespanMonths - 6),
  });
  const lifeUp = calculateShopping({
    ...input,
    lifespanMonths: input.lifespanMonths + 6,
  });
  const shipDown = calculateShopping({
    ...input,
    shipping: Math.max(0, Math.round(input.shipping * 0.8)),
  });
  const shipUp = calculateShopping({
    ...input,
    shipping: Math.round(input.shipping * 1.2),
  });

  let maxGoodFee: number | null = null;
  for (let fee = 0; fee <= 30; fee += 0.5) {
    const r = calculateShopping({ ...input, feePercent: fee });
    if (r.rating === "good") maxGoodFee = fee;
  }

  return {
    kind: "shopping",
    threshold:
      maxGoodFee != null
        ? `手續費壓在 ${maxGoodFee}% 以內，評級仍可維持「划得來」`
        : `以目前壽命／運關條件，即使 0% 手續費也難進「划得來」——先拉長使用壽命或砍運費`,
    rows: [
      {
        label: "手續費 ±2%",
        baseline: `月均 NT$${base.monthlyCost}｜${ratingLabel(base.rating)}`,
        downside: `+2% → 月均 NT$${feeUp.monthlyCost}｜${ratingLabel(feeUp.rating)}`,
        upside: `-2% → 月均 NT$${feeDown.monthlyCost}｜${ratingLabel(feeDown.rating)}`,
        insight: `手續費每多 2 個百分點，月均約差 NT$${Math.abs(feeUp.monthlyCost - base.monthlyCost)}`,
      },
      {
        label: "使用壽命 ±6 月",
        baseline: `${input.lifespanMonths} 月｜月均 NT$${base.monthlyCost}`,
        downside: `-6 月 → 月均 NT$${lifeDown.monthlyCost}｜${ratingLabel(lifeDown.rating)}`,
        upside: `+6 月 → 月均 NT$${lifeUp.monthlyCost}｜${ratingLabel(lifeUp.rating)}`,
        insight: "壽命假設一縮短，划算度會比手續費更敏感",
      },
      {
        label: "運關 ±20%",
        baseline: `運關 NT$${input.shipping}｜總成本 NT$${base.totalCost}`,
        downside: `+20% → 總成本 NT$${shipUp.totalCost}`,
        upside: `-20% → 總成本 NT$${shipDown.totalCost}`,
        insight: `運關波動對總成本影響約 NT$${Math.abs(shipUp.totalCost - base.totalCost)}`,
      },
    ],
  };
}

function sidehustleSensitivity(input: SidehustleInput): SensitivityReport {
  const base = calculateSidehustle(input);
  const revDown = calculateSidehustle({
    ...input,
    revenuePerDeal: Math.max(0, Math.round(input.revenuePerDeal * 0.9)),
  });
  const revUp = calculateSidehustle({
    ...input,
    revenuePerDeal: Math.round(input.revenuePerDeal * 1.1),
  });
  const hrsDown = calculateSidehustle({
    ...input,
    weeklyHours: Math.max(0.5, Math.round(input.weeklyHours * 0.8 * 10) / 10),
  });
  const hrsUp = calculateSidehustle({
    ...input,
    weeklyHours: Math.round(input.weeklyHours * 1.2 * 10) / 10,
  });

  let minRevForWage: number | null = null;
  const targetHourly = 190;
  for (let rev = input.materialCost; rev <= input.materialCost + 20000; rev += 20) {
    const r = calculateSidehustle({ ...input, revenuePerDeal: rev });
    if (r.realHourly >= targetHourly) {
      minRevForWage = rev;
      break;
    }
  }

  return {
    kind: "sidehustle",
    threshold:
      minRevForWage != null
        ? `單筆營業額至少 NT$${minRevForWage}，真實時薪才站上約 NT$${targetHourly}`
        : `在目前工時／固定支出下，單筆很難拉到基本工資時薪——先砍隱形工時或固定成本`,
    rows: [
      {
        label: "單筆營業額 ±10%",
        baseline: `時薪 NT$${base.realHourly}｜${ratingLabel(base.rating)}`,
        downside: `-10% → 時薪 NT$${revDown.realHourly}｜${ratingLabel(revDown.rating)}`,
        upside: `+10% → 時薪 NT$${revUp.realHourly}｜${ratingLabel(revUp.rating)}`,
        insight: `售價每動 10%，時薪約差 NT$${Math.abs(revUp.realHourly - base.realHourly)}`,
      },
      {
        label: "每週工時 ±20%",
        baseline: `${input.weeklyHours} hr｜時薪 NT$${base.realHourly}`,
        downside: `+20% 工時 → 時薪 NT$${hrsUp.realHourly}`,
        upside: `-20% 工時 → 時薪 NT$${hrsDown.realHourly}`,
        insight: "備料／私訊變長時，時薪會被時間直接稀釋",
      },
      {
        label: "回本節奏",
        baseline:
          base.paybackMonthsAtOnePerWeek != null
            ? `每週 1 單約 ${base.paybackMonthsAtOnePerWeek} 個月回本`
            : "目前毛利無法回本",
        downside:
          revDown.paybackMonthsAtOnePerWeek != null
            ? `售價 -10% → ${revDown.paybackMonthsAtOnePerWeek} 個月`
            : "售價下修後更難回本",
        upside:
          revUp.paybackMonthsAtOnePerWeek != null
            ? `售價 +10% → ${revUp.paybackMonthsAtOnePerWeek} 個月`
            : "—",
        insight:
          base.breakEvenDealsPerMonth != null
            ? `每月至少 ${base.breakEvenDealsPerMonth} 單才打平固定支出`
            : "先讓單筆貢獻毛利轉正",
      },
    ],
  };
}

function subscriptionSensitivity(input: SubscriptionInput): SensitivityReport {
  const base = calculateSubscription(input);
  const usesDown = calculateSubscription({
    ...input,
    weeklyUses: Math.max(0, Math.round((input.weeklyUses - 1) * 10) / 10),
  });
  const usesUp = calculateSubscription({
    ...input,
    weeklyUses: Math.round((input.weeklyUses + 1) * 10) / 10,
  });
  const altDown = calculateSubscription({
    ...input,
    alternativePerUse: Math.max(0, Math.round(input.alternativePerUse * 0.8)),
  });
  const altUp = calculateSubscription({
    ...input,
    alternativePerUse: Math.round(input.alternativePerUse * 1.2),
  });

  const breakEven = base.breakEvenUsesPerWeek;

  return {
    kind: "subscription",
    threshold:
      breakEven != null
        ? `每週至少使用約 ${breakEven} 次，單次成本才不輸「用多少買多少」`
        : "缺少單次替代價時，先用年度總額當心理帳戶上限",
    rows: [
      {
        label: "每週用量 ±1 次",
        baseline: `單次 NT$${base.costPerUse}｜${ratingLabel(base.rating)}`,
        downside: `-1 次 → 單次 NT$${usesDown.costPerUse}｜${ratingLabel(usesDown.rating)}`,
        upside: `+1 次 → 單次 NT$${usesUp.costPerUse}｜${ratingLabel(usesUp.rating)}`,
        insight: "用量一掉，會員稅感會立刻放大",
      },
      {
        label: "替代單次價 ±20%",
        baseline: `替代 NT$${input.alternativePerUse}｜年省 NT$${base.savingsVsAlternative}`,
        downside: `替代變便宜 → 年省 NT$${altDown.savingsVsAlternative}`,
        upside: `替代變貴 → 年省 NT$${altUp.savingsVsAlternative}`,
        insight: "外面單次變便宜時，訂閱優勢會被瞬間吃掉",
      },
      {
        label: "年度現金流出",
        baseline: `一年 NT$${base.annualCost}`,
        downside: `若含違約金退出，還可能再加 NT$${Math.round(input.earlyTerminateFee)}`,
        upside: input.yearlyFee > 0 ? `已用年費方案鎖年度上限` : `改年繳前先確認會用滿`,
        insight: "先設取消日曆，再談有沒有要續約",
      },
    ],
  };
}

export function buildSensitivityReport(
  kind: CalculatorKind,
  input: ShoppingInput | SidehustleInput | SubscriptionInput
): SensitivityReport {
  if (kind === "shopping") {
    return shoppingSensitivity(input as ShoppingInput);
  }
  if (kind === "sidehustle") {
    return sidehustleSensitivity(input as SidehustleInput);
  }
  return subscriptionSensitivity(input as SubscriptionInput);
}

/** Exported for tests — ensure shopping threshold math is stable. */
export function shoppingMaxGoodFeePercent(input: ShoppingInput): number | null {
  let maxGoodFee: number | null = null;
  for (let fee = 0; fee <= 30; fee += 0.5) {
    const r: ShoppingResult = calculateShopping({ ...input, feePercent: fee });
    if (r.rating === "good") maxGoodFee = fee;
  }
  return maxGoodFee;
}

export function sidehustleMinRevenueForHourly(
  input: SidehustleInput,
  targetHourly = 190
): number | null {
  for (let rev = input.materialCost; rev <= input.materialCost + 20000; rev += 20) {
    const r: SidehustleResult = calculateSidehustle({
      ...input,
      revenuePerDeal: rev,
    });
    if (r.realHourly >= targetHourly) return rev;
  }
  return null;
}

export function subscriptionBreakEvenUses(
  input: SubscriptionInput
): number | null {
  const r: SubscriptionResult = calculateSubscription(input);
  return r.breakEvenUsesPerWeek;
}
