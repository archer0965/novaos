"use client";

import type { AnyCalcResult } from "@/lib/calculators";
import { cn } from "@/lib/utils";

function money(n: number): string {
  return `NT$ ${n.toLocaleString("zh-TW")}`;
}

export function ResultMetrics({
  result,
  className,
}: {
  result: AnyCalcResult;
  className?: string;
}) {
  const items =
    result.kind === "shopping"
      ? [
          { label: "入手總成本", value: money(result.totalCost), tone: "cyan" as const },
          { label: "月均分攤", value: money(result.monthlyCost), tone: "amber" as const },
        ]
      : result.kind === "sidehustle"
        ? [
            {
              label: "真實時薪",
              value: money(result.realHourly),
              tone: "cyan" as const,
            },
            {
              label: "回本單量",
              value:
                result.paybackDeals != null ? `${result.paybackDeals} 單` : "無法回本",
              tone: "amber" as const,
            },
          ]
        : [
            {
              label: "年度總花費",
              value: money(result.annualCost),
              tone: "cyan" as const,
            },
            {
              label: "單次真實成本",
              value: money(result.costPerUse),
              tone: "amber" as const,
            },
            {
              label: "相對單次差額",
              value: money(result.savingsVsAlternative),
              tone: result.savingsVsAlternative >= 0 ? ("good" as const) : ("trap" as const),
            },
          ];

  return (
    <div className={cn("grid gap-2.5 sm:grid-cols-2", className)}>
      {items.map((item) => (
        <div
          key={`${item.label}-${item.value}`}
          className={cn(
            "calcboom-metric-pop rounded-2xl border px-3.5 py-3",
            item.tone === "cyan" && "border-cyan-300/20 bg-cyan-400/[0.07]",
            item.tone === "amber" && "border-amber-300/20 bg-amber-400/[0.07]",
            item.tone === "good" && "border-emerald-300/25 bg-emerald-400/[0.08]",
            item.tone === "trap" && "border-rose-300/25 bg-rose-400/[0.08]"
          )}
        >
          <p className="text-[11px] font-medium tracking-wide text-slate-400">
            {item.label}
          </p>
          <p
            className={cn(
              "mt-1 font-display text-2xl font-black tabular-nums tracking-tight",
              item.tone === "cyan" && "text-cyan-100",
              item.tone === "amber" && "text-amber-100",
              item.tone === "good" && "text-emerald-200",
              item.tone === "trap" && "text-rose-200"
            )}
          >
            {item.value}
          </p>
        </div>
      ))}
    </div>
  );
}
