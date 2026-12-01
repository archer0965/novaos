"use client";

import { Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DramaEvent, FloatNumber } from "@/components/rebirth-game/events";
import { cn } from "@/lib/utils";

const KIND_STYLE: Record<
  DramaEvent["kind"],
  { bar: string; chip: string }
> = {
  wealth: { bar: "bg-amber-400", chip: "text-amber-300" },
  ghost: { bar: "bg-cyan-400", chip: "text-cyan-300" },
  beast: { bar: "bg-rose-400", chip: "text-rose-300" },
  boost: { bar: "bg-sky-400", chip: "text-sky-300" },
  breakthrough: { bar: "bg-fuchsia-300", chip: "text-fuchsia-200" },
  prestige: { bar: "bg-yellow-300", chip: "text-yellow-200" },
  talent: { bar: "bg-emerald-400", chip: "text-emerald-300" },
  trigger: { bar: "bg-orange-400", chip: "text-orange-300" },
  system: { bar: "bg-slate-400", chip: "text-slate-300" },
};

export function EventLogWall({
  events,
  floats,
  freeBoostsLeft,
  seasonPassBoosts,
  adFreeActive,
  disabled,
  onTrigger,
  onBoost,
  onDoubleClaim,
}: {
  events: DramaEvent[];
  floats: FloatNumber[];
  freeBoostsLeft: number;
  seasonPassBoosts: number;
  adFreeActive: boolean;
  disabled?: boolean;
  onTrigger: () => void;
  onBoost: () => void;
  onDoubleClaim: () => void;
}) {
  const visibleFloats = floats.slice(0, 6);

  return (
    <section className="rebirth-panel-hero relative overflow-hidden rounded-2xl border border-white/10 bg-[#070d1c]/95 shadow-[0_20px_50px_rgba(2,6,23,0.5)] sm:rounded-3xl">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-70 max-md:hidden"
        style={{
          backgroundImage:
            "linear-gradient(rgba(148,163,184,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.05) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
          maskImage:
            "radial-gradient(ellipse 80% 70% at 50% 30%, black, transparent 75%)",
        }}
      />

      <div className="relative border-b border-white/10 px-3 py-3 sm:px-4 md:px-5">
        <p className="text-xs font-medium tracking-wide text-amber-200/90">
          爆彈打臉 Log 牆
        </p>
        <h2 className="font-display text-lg text-white">短劇高光現場轉播</h2>
      </div>

      <div className="relative grid gap-0 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        {/* Mobile: actions first so primary CTA is above the fold */}
        <div className="relative order-1 flex flex-col justify-between gap-3 p-3 sm:gap-4 sm:p-4 md:order-2 md:p-5">
          <div className="relative min-h-[100px] overflow-hidden rounded-2xl border border-dashed border-white/15 bg-black/20 p-3 sm:min-h-[120px] sm:p-4">
            <p className="text-xs text-white/45">跳字舞台</p>
            <p className="mt-2 text-sm text-white/70">
              主觸發會爆出神豪／御鬼／御獸短劇事件與數字跳字。
            </p>
            {visibleFloats.map((f) => (
              <span
                key={f.id}
                className={cn(
                  "rebirth-float absolute text-sm font-bold tabular-nums",
                  f.tone === "gold" && "text-amber-300",
                  f.tone === "cyan" && "text-cyan-300",
                  f.tone === "rose" && "text-rose-300",
                  f.tone === "amber" && "text-orange-300"
                )}
                style={{ left: `${f.x}%`, top: `${f.y}%` }}
              >
                {f.text}
              </span>
            ))}
          </div>

          <div className="space-y-2">
            <Button
              size="lg"
              className="rebirth-touch h-14 w-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 text-lg font-bold tracking-wide text-slate-950 shadow-[0_12px_40px_rgba(251,146,60,0.35)] hover:from-amber-300 hover:via-orange-400 hover:to-rose-400 sm:h-16 sm:text-xl"
              disabled={disabled}
              onClick={onTrigger}
            >
              猛擊打臉／系統簽到
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="secondary"
                className="rebirth-touch gap-1.5 px-2"
                disabled={disabled}
                onClick={onBoost}
              >
                <Zap className="h-4 w-4 shrink-0" />
                <span className="truncate">免費加速</span>
                <span className="shrink-0 text-[10px] opacity-70">
                  {freeBoostsLeft}
                  {seasonPassBoosts ? `+${seasonPassBoosts}` : ""}
                </span>
              </Button>
              <Button
                variant="outline"
                className="rebirth-touch border-white/20 bg-white/5 px-2 text-white hover:bg-white/10 hover:text-white"
                disabled={disabled}
                onClick={onDoubleClaim}
              >
                <span className="truncate">
                  {adFreeActive ? "雙倍領取（月卡）" : "雙倍領取"}
                </span>
              </Button>
            </div>
            <p className="text-[11px] leading-relaxed text-white/45">
              暫不接廣告 SDK。雙倍領取會優先使用月卡；否則消耗 1 次每日免費加速。
            </p>
          </div>
        </div>

        <div className="relative order-2 max-h-[280px] overflow-hidden border-t border-white/10 sm:max-h-[320px] md:order-1 md:max-h-[340px] md:border-r md:border-t-0">
          <div className="rebirth-log-scroll flex h-full max-h-[280px] flex-col gap-2 overflow-y-auto p-3 sm:max-h-[320px] sm:p-4 md:max-h-[340px] md:p-5">
            {events.length === 0 ? (
              <p className="text-sm text-white/45">
                點擊主觸發或升級系統，爽文事件會滾動出現在這裡。
              </p>
            ) : (
              events.map((event, index) => {
                const style = KIND_STYLE[event.kind];
                return (
                  <article
                    key={event.id}
                    className={cn(
                      "relative overflow-hidden rounded-2xl border border-white/8 bg-white/[0.03] px-3 py-2.5",
                      index === 0 && "rebirth-log-item ring-1 ring-amber-300/30"
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "absolute inset-y-0 left-0 w-1",
                        style.bar
                      )}
                    />
                    <p className={cn("pl-2 text-xs font-semibold", style.chip)}>
                      {event.title}
                    </p>
                    <p className="mt-0.5 break-words pl-2 text-sm leading-snug text-white/80">
                      {event.body}
                    </p>
                  </article>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
