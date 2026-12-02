import type { AnyCalcResult, CalculatorKind } from "@/lib/calculators";
import { RATING_META } from "@/lib/calculators/types";
import { CALCBOOM_PRODUCT } from "@/lib/calcboom/constants";

const KIND_LABEL: Record<CalculatorKind, string> = {
  shopping: "網購／代購划算度",
  sidehustle: "副業真實時薪",
  subscription: "訂閱隱形成本",
};

function primaryStat(result: AnyCalcResult): string {
  switch (result.kind) {
    case "shopping":
      return `入手總成本 NT$${result.totalCost}｜月均 NT$${result.monthlyCost}`;
    case "sidehustle":
      return `真實時薪 NT$${result.realHourly}｜回本 ${result.paybackDeals ?? "∞"} 單`;
    case "subscription":
      return `一年 NT$${result.annualCost}｜單次 NT$${result.costPerUse}`;
  }
}

/** Threads 脆風短文 — 帶精準數字與情緒鉤子 */
export function buildThreadsCopy(
  kind: CalculatorKind,
  result: AnyCalcResult,
  options?: { unlocked?: boolean }
): string {
  const meta = RATING_META[result.rating];
  const tip = options?.unlocked ? result.tips[0] : result.tips[0];
  const lines = [
    `剛用 ${CALCBOOM_PRODUCT.name} 算了「${KIND_LABEL[kind]}」`,
    ``,
    `${meta.emoji} ${meta.label}`,
    primaryStat(result),
    ``,
    `避坑一句：${tip}`,
    ``,
    result.rating === "trap"
      ? `不是我小氣，是數字太誠實 😭`
      : result.rating === "good"
        ? `這次勉強可以對自己交代 🙂`
        : `先別衝動下單，再想 10 分鐘 🧠`,
    ``,
    `→ ${CALCBOOM_PRODUCT.name}｜拓新雲端 NovaOS`,
    `paycheck.com.de/calcboom`,
  ];
  return lines.join("\n");
}

export function shareCardWatermark(seed?: string): string {
  const raw = (seed || `${Date.now()}`).replace(/[^a-zA-Z0-9]/g, "").slice(-6);
  return `CB-${raw.toUpperCase()}`;
}
