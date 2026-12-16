"use client";

import { forwardRef } from "react";
import type { AnyCalcResult, CalculatorKind } from "@/lib/calculators";
import { RATING_META } from "@/lib/calculators/types";
import { CALCBOOM_PRODUCT } from "@/lib/calcboom/constants";
import { shareCardWatermark } from "@/lib/calcboom/copy";
import { cn } from "@/lib/utils";

const KIND_TITLE: Record<CalculatorKind, string> = {
  shopping: "網購／代購划算度",
  sidehustle: "副業真實時薪",
  subscription: "訂閱隱形成本",
};

function statsFor(result: AnyCalcResult): { label: string; value: string }[] {
  switch (result.kind) {
    case "shopping":
      return [
        { label: "入手總成本", value: `NT$ ${result.totalCost.toLocaleString("zh-TW")}` },
        { label: "月均分攤", value: `NT$ ${result.monthlyCost.toLocaleString("zh-TW")}` },
      ];
    case "sidehustle":
      return [
        { label: "真實時薪", value: `NT$ ${result.realHourly.toLocaleString("zh-TW")}` },
        {
          label: "回本單量",
          value: result.paybackDeals != null ? `${result.paybackDeals} 單` : "無法回本",
        },
      ];
    case "subscription":
      return [
        { label: "年度總花費", value: `NT$ ${result.annualCost.toLocaleString("zh-TW")}` },
        { label: "單次真實成本", value: `NT$ ${result.costPerUse.toLocaleString("zh-TW")}` },
      ];
  }
}

export type ShareCardProps = {
  kind: CalculatorKind;
  result: AnyCalcResult;
  tipIndex?: number;
  /** 免費版僅基礎分享卡（1 條避坑）；解鎖後標示完整版 */
  unlocked?: boolean;
  className?: string;
};

export const ShareCard = forwardRef<HTMLDivElement, ShareCardProps>(
  function ShareCard(
    { kind, result, tipIndex = 0, unlocked = false, className },
    ref
  ) {
    const meta = RATING_META[result.rating];
    const safeTipIndex = unlocked
      ? Math.min(tipIndex, result.tips.length - 1)
      : 0;
    const tip = result.tips[safeTipIndex];
    const watermark = shareCardWatermark(result.headline);
    const stats = statsFor(result);

    return (
      <div
        ref={ref}
        className={cn(
          "relative aspect-[4/5] w-full overflow-hidden rounded-[1.35rem]",
          "bg-[radial-gradient(ellipse_at_18%_0%,#164e63_0%,#0b1220_42%,#05070f_100%)]",
          "text-slate-50 shadow-2xl shadow-cyan-950/40",
          className
        )}
      >
        <div className="pointer-events-none absolute -left-10 top-16 h-40 w-40 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -right-8 bottom-24 h-36 w-36 rounded-full bg-amber-400/10 blur-3xl" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(148,163,184,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.4) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />

        <div className="relative flex h-full flex-col p-6 sm:p-7">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.2em] text-cyan-300/90">
                NOVAOS
              </p>
              <p className="mt-1 text-lg font-bold tracking-tight text-white">
                {CALCBOOM_PRODUCT.name}
              </p>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-right">
              <p className="text-[10px] text-slate-400">防偽浮水印</p>
              <p className="font-mono text-xs text-cyan-200">{watermark}</p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2">
            <p className="text-sm text-slate-400">{KIND_TITLE[kind]}</p>
            <span
              className={cn(
                "rounded-md px-2 py-0.5 text-[10px] font-semibold tracking-wide",
                unlocked
                  ? "bg-cyan-400/20 text-cyan-200"
                  : "bg-white/10 text-slate-300"
              )}
            >
              {unlocked ? "完整版" : "基礎分享卡"}
            </span>
          </div>

          <div
            className={cn(
              "mt-3 inline-flex w-fit items-center gap-2 rounded-2xl px-4 py-3 text-2xl font-black",
              result.rating === "good" && "bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-300/30",
              result.rating === "caution" && "bg-amber-400/15 text-amber-200 ring-1 ring-amber-300/30",
              result.rating === "trap" && "bg-rose-400/15 text-rose-300 ring-1 ring-rose-300/30"
            )}
          >
            <span aria-hidden>{meta.emoji}</span>
            <span>{meta.label}</span>
          </div>

          <div className="mt-6 grid gap-3">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-white/10 bg-black/25 px-4 py-3"
              >
                <p className="text-[11px] uppercase tracking-wider text-slate-400">
                  {stat.label}
                </p>
                <p className="mt-1 font-display text-2xl font-black tabular-nums tracking-tight text-white">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-auto pt-6">
            <p className="text-[11px] font-semibold tracking-wider text-cyan-300/80">
              避坑金句
            </p>
            <p className="mt-2 text-base font-medium leading-relaxed text-slate-100">
              {tip}
            </p>
            <p className="mt-5 text-[11px] text-slate-500">
              paycheck.com.de/calcboom
            </p>
          </div>
        </div>
      </div>
    );
  }
);
