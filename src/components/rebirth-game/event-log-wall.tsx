"use client";

import { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DramaEvent, FloatNumber } from "@/components/rebirth-game/events";
import { cn } from "@/lib/utils";

const KIND_STYLE: Record<
  DramaEvent["kind"],
  { bar: string; chip: string; text: string }
> = {
  wealth: { bar: "bg-amber-400", chip: "text-amber-300", text: "text-amber-100" },
  ghost: { bar: "bg-violet-400", chip: "text-violet-300", text: "text-violet-100" },
  beast: { bar: "bg-rose-400", chip: "text-rose-300", text: "text-rose-100" },
  boost: { bar: "bg-sky-400", chip: "text-sky-300", text: "text-sky-100" },
  breakthrough: {
    bar: "bg-fuchsia-300",
    chip: "text-fuchsia-200",
    text: "text-fuchsia-100",
  },
  prestige: { bar: "bg-yellow-300", chip: "text-yellow-200", text: "text-yellow-50" },
  talent: { bar: "bg-emerald-400", chip: "text-emerald-300", text: "text-emerald-100" },
  trigger: { bar: "bg-orange-400", chip: "text-orange-300", text: "text-orange-100" },
  system: { bar: "bg-slate-400", chip: "text-slate-300", text: "text-slate-100" },
};

type ClickBurst = {
  id: string;
  x: number;
  y: number;
  text: string;
};

export function EventLogWall({
  events,
  floats,
  freeBoostsLeft,
  seasonPassBoosts,
  adFreeActive,
  disabled,
  lastBurstText,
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
  /** 最近一次打臉跳字文字（按鈕點擊位置用） */
  lastBurstText?: string | null;
  onTrigger: () => void;
  onBoost: () => void;
  onDoubleClaim: () => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [bursts, setBursts] = useState<ClickBurst[]>([]);
  const [pressed, setPressed] = useState(false);
  const visibleFloats = floats.slice(0, 6);

  function handleSlap(e: React.MouseEvent | React.PointerEvent) {
    if (disabled) return;
    const rect = stageRef.current?.getBoundingClientRect();
    const clientX = "clientX" in e ? e.clientX : 0;
    const clientY = "clientY" in e ? e.clientY : 0;
    const x = rect ? ((clientX - rect.left) / rect.width) * 100 : 50;
    const y = rect ? ((clientY - rect.top) / rect.height) * 100 : 40;
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setBursts((prev) =>
      [
        ...prev,
        {
          id,
          x: Math.min(88, Math.max(12, x)),
          y: Math.min(70, Math.max(18, y)),
          text: lastBurstText || "暴擊！",
        },
      ].slice(-5)
    );
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== id));
    }, 1100);
    onTrigger();
  }

  return (
    <section className="rebirth-panel-hero rebirth-keep-glow rebirth-dialogue relative overflow-hidden rounded-2xl sm:rounded-3xl">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "linear-gradient(rgba(245,158,11,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(139,92,246,0.05) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />

      <div className="relative border-b border-amber-400/20 px-3 py-3 sm:px-4 md:px-5">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-amber-300/90">
          DRAMA LOG · 爆彈打臉戰報
        </p>
        <h2 className="rebirth-title-glow mt-0.5 font-display text-xl font-semibold sm:text-2xl">
          短劇高光現場轉播
        </h2>
      </div>

      <div className="relative grid gap-0 md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        {/* CTA / stage first on mobile */}
        <div
          ref={stageRef}
          className="relative order-1 flex flex-col justify-between gap-3 p-3 sm:gap-4 sm:p-4 md:order-2 md:p-5"
        >
          <div className="relative min-h-[110px] overflow-hidden rounded-2xl border border-dashed border-amber-400/25 bg-black/35 p-3 sm:min-h-[130px] sm:p-4">
            <p className="text-[11px] tracking-wide text-amber-200/70">
              暴擊跳字舞台
            </p>
            <p className="mt-1 text-sm text-white/65">
              點擊下方主按鈕，金色大數與短劇戰報同時爆出。
            </p>
            <AnimatePresence>
              {bursts.map((b) => (
                <motion.span
                  key={b.id}
                  className="pointer-events-none absolute font-display text-xl font-black tabular-nums text-amber-300 sm:text-2xl"
                  style={{
                    left: `${b.x}%`,
                    top: `${b.y}%`,
                    textShadow:
                      "0 0 12px rgba(245,158,11,0.9), 0 2px 8px rgba(0,0,0,0.6)",
                  }}
                  initial={{ opacity: 0, y: 8, scale: 0.7, x: "-50%" }}
                  animate={{ opacity: [0, 1, 1, 0], y: -48, scale: 1.15 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.05, ease: "easeOut" }}
                >
                  {b.text}
                </motion.span>
              ))}
            </AnimatePresence>
            {visibleFloats.map((f) => (
              <span
                key={f.id}
                className={cn(
                  "rebirth-float absolute text-sm font-bold tabular-nums",
                  f.tone === "gold" && "text-amber-300",
                  f.tone === "cyan" && "text-violet-300",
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
            <motion.div
              animate={pressed ? { scale: 0.96 } : { scale: 1 }}
              transition={{ type: "spring", stiffness: 500, damping: 28 }}
            >
              <Button
                size="lg"
                className="rebirth-touch rebirth-keep-glow h-14 w-full border border-amber-200/40 bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 text-lg font-black tracking-wide text-slate-950 shadow-[0_0_32px_rgba(245,158,11,0.45)] hover:from-amber-300 hover:via-orange-400 hover:to-rose-400 sm:h-16 sm:text-xl"
                disabled={disabled}
                onPointerDown={() => setPressed(true)}
                onPointerUp={() => setPressed(false)}
                onPointerLeave={() => setPressed(false)}
                onClick={handleSlap}
              >
                猛擊打臉／系統簽到
              </Button>
            </motion.div>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="secondary"
                className="rebirth-touch gap-1.5 border border-violet-400/30 bg-violet-500/15 px-2 text-violet-50 hover:bg-violet-500/25"
                disabled={disabled}
                onClick={onBoost}
              >
                <Zap className="h-4 w-4 shrink-0 text-amber-300" />
                <span className="truncate">免費加速</span>
                <span className="shrink-0 text-[10px] opacity-70">
                  {freeBoostsLeft}
                  {seasonPassBoosts ? `+${seasonPassBoosts}` : ""}
                </span>
              </Button>
              <Button
                variant="outline"
                className="rebirth-touch border-rose-400/35 bg-rose-500/10 px-2 text-rose-50 hover:bg-rose-500/20 hover:text-white"
                disabled={disabled}
                onClick={onDoubleClaim}
              >
                <span className="truncate">
                  {adFreeActive ? "雙倍領取（月卡）" : "雙倍領取"}
                </span>
              </Button>
            </div>
            <p className="text-[11px] leading-relaxed text-white/45">
              暫不接廣告 SDK。雙倍領取優先月卡；否則消耗每日免費加速。
            </p>
          </div>
        </div>

        <div className="relative order-2 max-h-[280px] overflow-hidden border-t border-amber-400/15 sm:max-h-[320px] md:order-1 md:max-h-[340px] md:border-r md:border-t-0">
          <div className="rebirth-log-scroll flex h-full max-h-[280px] flex-col gap-2 overflow-y-auto p-3 sm:max-h-[320px] sm:p-4 md:max-h-[340px] md:p-5">
            {events.length === 0 ? (
              <p className="rebirth-dialogue-line text-sm text-amber-100/60">
                &gt; 等待第一記猛擊打臉……
              </p>
            ) : (
              events.map((event, index) => {
                const style = KIND_STYLE[event.kind];
                return (
                  <article
                    key={event.id}
                    className={cn(
                      "relative overflow-hidden rounded-xl border border-white/10 bg-black/30 px-3 py-2.5",
                      index === 0 &&
                        "rebirth-log-item ring-1 ring-amber-300/40 shadow-[0_0_18px_rgba(245,158,11,0.2)]"
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "absolute inset-y-0 left-0 w-1",
                        style.bar
                      )}
                    />
                    <p
                      className={cn(
                        "rebirth-dialogue-line pl-2 text-[11px] font-bold tracking-wide",
                        style.chip
                      )}
                    >
                      【{event.title}】
                    </p>
                    <p
                      className={cn(
                        "rebirth-dialogue-line mt-0.5 break-words pl-2 text-sm leading-snug",
                        index === 0 ? style.text : "text-white/75"
                      )}
                    >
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
