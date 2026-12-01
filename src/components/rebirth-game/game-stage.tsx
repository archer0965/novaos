"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Zap } from "lucide-react";
import { ArtSlot } from "@/components/rebirth-game/art/art-slot";
import { REBIRTH_ART } from "@/components/rebirth-game/art/paths";
import {
  ArrayCircleSvg,
  FoeSilhouetteSvg,
  TrackTotemSvg,
} from "@/components/rebirth-game/art/svg-totems";
import type { DramaEvent } from "@/components/rebirth-game/events";
import type { TrackId } from "@/lib/rebirth-game";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type HitFx = {
  id: string;
  x: number;
  y: number;
  text: string;
};

type Barrage = {
  id: string;
  text: string;
  y: number;
  tone: "gold" | "violet" | "rose";
};

const HERO_ART: Record<TrackId, string> = {
  wealth: REBIRTH_ART.heroWealth,
  ghost: REBIRTH_ART.heroGhost,
  beast: REBIRTH_ART.heroBeast,
};

export function GameStage({
  realmStage,
  title,
  activeTrack,
  burstText,
  events,
  disabled,
  freeBoostsLeft,
  seasonPassBoosts,
  adFreeActive,
  hitPulse,
  onSlap,
  onBoost,
  onDoubleClaim,
}: {
  realmStage: number;
  title: string;
  activeTrack: TrackId;
  burstText: string;
  events: DramaEvent[];
  disabled?: boolean;
  freeBoostsLeft: number;
  seasonPassBoosts: number;
  adFreeActive: boolean;
  /** 每次打臉遞增，驅動受擊動畫 */
  hitPulse: number;
  onSlap: () => void;
  onBoost: () => void;
  onDoubleClaim: () => void;
}) {
  const [hits, setHits] = useState<HitFx[]>([]);
  const [shock, setShock] = useState(0);
  const [pressed, setPressed] = useState(false);
  const [barrages, setBarrages] = useState<Barrage[]>([]);

  const particles = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        id: i,
        left: 8 + ((i * 17) % 84),
        delay: (i % 7) * 0.35,
        dur: 4 + (i % 5),
        size: 2 + (i % 3),
      })),
    []
  );

  useEffect(() => {
    if (!hitPulse) return;
    const id = `${hitPulse}`;
    setShock(hitPulse);
    setHits((prev) =>
      [
        ...prev,
        {
          id,
          x: 42 + Math.random() * 28,
          y: 28 + Math.random() * 24,
          text: burstText,
        },
      ].slice(-5)
    );
    const latest = events[0];
    if (latest) {
      const tone: Barrage["tone"] =
        latest.kind === "ghost"
          ? "violet"
          : latest.kind === "beast"
            ? "rose"
            : "gold";
      setBarrages((prev) =>
        [
          {
            id: `${latest.id}-${hitPulse}`,
            text: `${latest.title} · ${latest.body}`,
            y: 18 + Math.random() * 50,
            tone,
          },
          ...prev,
        ].slice(0, 4)
      );
    }
    const t = window.setTimeout(() => {
      setHits((prev) => prev.filter((h) => h.id !== id));
    }, 1000);
    return () => window.clearTimeout(t);
  }, [hitPulse, burstText, events]);

  useEffect(() => {
    if (barrages.length === 0) return;
    const t = window.setTimeout(() => {
      setBarrages((prev) => prev.slice(0, -1));
    }, 2200);
    return () => window.clearTimeout(t);
  }, [barrages]);

  function handleSlap() {
    if (disabled) return;
    onSlap();
  }

  return (
    <section className="rebirth-keep-glow rebirth-glow-violet relative overflow-hidden rounded-2xl border border-violet-400/30 bg-[#070b14] sm:rounded-3xl">
      {/* Backdrop */}
      <div className="absolute inset-0">
        <ArtSlot
          src={REBIRTH_ART.backdrop}
          alt="舞台背景"
          className="opacity-80"
          imgClassName="object-cover"
          fallback={
            <div
              className="h-full w-full"
              style={{
                background:
                  "radial-gradient(ellipse at 50% 20%, rgba(139,92,246,0.35), transparent 50%), radial-gradient(ellipse at 80% 70%, rgba(245,158,11,0.2), transparent 45%), radial-gradient(ellipse at 20% 80%, rgba(239,68,68,0.18), transparent 40%), linear-gradient(180deg,#0b1020,#060912 70%)",
              }}
            />
          }
        />
      </div>

      {/* Floating dust */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {particles.map((p) => (
          <motion.span
            key={p.id}
            className="absolute rounded-full bg-amber-200/70"
            style={{
              left: `${p.left}%`,
              width: p.size,
              height: p.size,
              bottom: "-4%",
              boxShadow: "0 0 8px rgba(251,191,36,0.8)",
            }}
            animate={{ y: ["0%", "-110%"], opacity: [0, 1, 0] }}
            transition={{
              duration: p.dur,
              delay: p.delay,
              repeat: Infinity,
              ease: "linear",
            }}
          />
        ))}
      </div>

      <div className="relative z-10 px-3 pb-3 pt-3 sm:px-4 sm:pb-4 sm:pt-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.2em] text-amber-300/80">
              2D STAGE · REALM {realmStage}
            </p>
            <p className="rebirth-title-glow font-display text-lg font-semibold sm:text-xl">
              【{title}】打臉舞台
            </p>
          </div>
          <div className="rebirth-realm-badge">
            {activeTrack === "wealth"
              ? "神豪系統"
              : activeTrack === "ghost"
                ? "御鬼系統"
                : "御獸系統"}
          </div>
        </div>

        {/* Arena */}
        <div className="relative mx-auto aspect-[16/11] w-full max-w-3xl overflow-hidden rounded-2xl border border-amber-400/20 bg-black/25 sm:aspect-[16/10]">
          {/* Magic array */}
          <motion.div
            className="pointer-events-none absolute left-1/2 top-[58%] h-[70%] w-[70%] -translate-x-1/2 -translate-y-1/2 opacity-80"
            animate={{ rotate: 360 }}
            transition={{ duration: 28, repeat: Infinity, ease: "linear" }}
          >
            <ArtSlot
              src={REBIRTH_ART.array}
              alt="法陣"
              fallback={<ArrayCircleSvg className="h-full w-full" />}
            />
          </motion.div>

          {/* Hero (left) */}
          <motion.div
            className="absolute bottom-[6%] left-[2%] h-[72%] w-[34%] sm:left-[6%] sm:w-[28%]"
            animate={
              shock
                ? { x: [0, -6, 4, 0], filter: ["brightness(1)", "brightness(1.3)", "brightness(1)"] }
                : { x: 0 }
            }
            transition={{ duration: 0.35 }}
          >
            <ArtSlot
              src={HERO_ART[activeTrack]}
              alt="我方立繪"
              fallback={
                <TrackTotemSvg track={activeTrack} className="h-full w-full" />
              }
            />
          </motion.div>

          {/* Foe (right) — hit shake */}
          <motion.div
            className="absolute bottom-[4%] right-[2%] h-[78%] w-[38%] sm:right-[5%] sm:w-[32%]"
            animate={
              shock
                ? {
                    x: [0, 10, -8, 6, 0],
                    rotate: [0, 2, -2, 1, 0],
                    filter: [
                      "brightness(1)",
                      "brightness(1.6)",
                      "brightness(0.9)",
                      "brightness(1)",
                    ],
                  }
                : { x: 0, rotate: 0 }
            }
            transition={{ duration: 0.42 }}
          >
            <ArtSlot
              src={REBIRTH_ART.foe}
              alt="對手立繪"
              fallback={<FoeSilhouetteSvg className="h-full w-full" />}
            />
          </motion.div>

          {/* Shockwave rings */}
          <AnimatePresence>
            {shock > 0 ? (
              <motion.div
                key={`wave-${shock}`}
                className="pointer-events-none absolute left-1/2 top-[48%] h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-amber-300"
                initial={{ scale: 0.2, opacity: 0.9 }}
                animate={{ scale: 3.2, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.55, ease: "easeOut" }}
                style={{ boxShadow: "0 0 24px rgba(245,158,11,0.7)" }}
              />
            ) : null}
          </AnimatePresence>

          {/* Slash beam */}
          <AnimatePresence>
            {shock > 0 ? (
              <motion.div
                key={`slash-${shock}`}
                className="pointer-events-none absolute left-[28%] top-[30%] h-1 w-[48%] origin-left rounded-full bg-gradient-to-r from-amber-200 via-white to-rose-400"
                initial={{ scaleX: 0, opacity: 0, rotate: -18 }}
                animate={{ scaleX: 1, opacity: [0, 1, 0], rotate: -18 }}
                transition={{ duration: 0.35 }}
                style={{ boxShadow: "0 0 18px rgba(255,255,255,0.8)" }}
              />
            ) : null}
          </AnimatePresence>

          {/* Crit numbers */}
          <AnimatePresence>
            {hits.map((h) => (
              <motion.span
                key={h.id}
                className="pointer-events-none absolute font-display text-2xl font-black tabular-nums text-amber-300 sm:text-3xl"
                style={{
                  left: `${h.x}%`,
                  top: `${h.y}%`,
                  textShadow:
                    "0 0 14px rgba(245,158,11,0.95), 0 2px 6px rgba(0,0,0,0.7)",
                }}
                initial={{ opacity: 0, y: 10, scale: 0.6, x: "-50%" }}
                animate={{ opacity: [0, 1, 1, 0], y: -56, scale: 1.2 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.95, ease: "easeOut" }}
              >
                {h.text}
              </motion.span>
            ))}
          </AnimatePresence>

          {/* Barrage lines */}
          <AnimatePresence>
            {barrages.map((b) => (
              <motion.div
                key={b.id}
                className={cn(
                  "pointer-events-none absolute max-w-[70%] truncate rounded-full border px-3 py-1 text-[11px] font-medium backdrop-blur-sm sm:text-xs",
                  b.tone === "gold" &&
                    "border-amber-400/40 bg-amber-500/15 text-amber-100",
                  b.tone === "violet" &&
                    "border-violet-400/40 bg-violet-500/15 text-violet-100",
                  b.tone === "rose" &&
                    "border-rose-400/40 bg-rose-500/15 text-rose-100"
                )}
                style={{ top: `${b.y}%`, right: "4%" }}
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.35 }}
              >
                {b.text}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Controls */}
        <div className="mt-3 space-y-2">
          <motion.div
            animate={pressed ? { scale: 0.96 } : { scale: 1 }}
            transition={{ type: "spring", stiffness: 480, damping: 26 }}
          >
            <Button
              size="lg"
              className="rebirth-touch rebirth-keep-glow h-14 w-full border border-amber-200/40 bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 text-lg font-black tracking-wide text-slate-950 shadow-[0_0_36px_rgba(245,158,11,0.5)] hover:from-amber-300 hover:via-orange-400 hover:to-rose-400 sm:h-16 sm:text-xl"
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
              className="rebirth-touch gap-1.5 border border-violet-400/30 bg-violet-500/15 text-violet-50 hover:bg-violet-500/25"
              disabled={disabled}
              onClick={onBoost}
            >
              <Zap className="h-4 w-4 text-amber-300" />
              免費加速
              <span className="text-[10px] opacity-70">
                {freeBoostsLeft}
                {seasonPassBoosts ? `+${seasonPassBoosts}` : ""}
              </span>
            </Button>
            <Button
              variant="outline"
              className="rebirth-touch border-rose-400/35 bg-rose-500/10 text-rose-50 hover:bg-rose-500/20 hover:text-white"
              disabled={disabled}
              onClick={onDoubleClaim}
            >
              {adFreeActive ? "雙倍領取（月卡）" : "雙倍領取"}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
