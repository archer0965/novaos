"use client";

import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, Loader2, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  GACHA_PITY_SSR,
  GACHA_PITY_UR,
  GACHA_POWER_BY_RARITY,
  GACHA_RATES,
  GACHA_SINGLE_COST,
  GACHA_TEN_COST,
  collectionPowerForPool,
  createDefaultGachaState,
  normalizeGachaState,
  pityCountdown,
  unitCombatPower,
  unitsForPool,
  type GachaPoolId,
  type GachaRarity,
  type SummonPullResult,
} from "@/lib/rebirth-game";
import type { LocalSave } from "@/components/rebirth-game/types";
import { ArtSlot } from "@/components/rebirth-game/art/art-slot";
import { REBIRTH_ART, unitArtPath } from "@/components/rebirth-game/art/paths";
import { RarityFrame } from "@/components/rebirth-game/art/rarity-frame";
import {
  ArrayCircleSvg,
  TrackTotemSvg,
} from "@/components/rebirth-game/art/svg-totems";
import { cn } from "@/lib/utils";

type Phase = "idle" | "casting" | "reveal";

const POOL_META: Record<
  GachaPoolId,
  { title: string; blurb: string; glow: string; track: "ghost" | "beast" }
> = {
  ghost: {
    title: "御鬼召喚祭壇",
    blurb: "陰符燃起——短劇鬼影簽下契約",
    glow: "rebirth-glow-violet",
    track: "ghost",
  },
  beast: {
    title: "御獸召喚祭壇",
    blurb: "獸吼震空——神獸認主降臨",
    glow: "rebirth-glow-crimson",
    track: "beast",
  },
};

export function SummonPanel({
  save,
  pending,
  lastPulls,
  onSummon,
}: {
  save: LocalSave;
  pending?: boolean;
  lastPulls?: SummonPullResult[] | null;
  onSummon: (
    pool: GachaPoolId,
    count: 1 | 10
  ) => void | Promise<SummonPullResult[] | null | void>;
}) {
  const [pool, setPool] = useState<GachaPoolId>("ghost");
  const [phase, setPhase] = useState<Phase>("idle");
  const [revealPulls, setRevealPulls] = useState<SummonPullResult[] | null>(
    null
  );
  const [castToken, setCastToken] = useState(0);
  const [showCodex, setShowCodex] = useState(false);
  const skipRef = useRef(false);

  const gacha = normalizeGachaState(
    save.state.gacha ?? createDefaultGachaState()
  );
  const poolState = gacha[pool];
  const cd = pityCountdown(poolState);
  const meta = POOL_META[pool];
  const assets =
    pool === "ghost" ? save.state.ghostAssets : save.state.beastAssets;
  const power = collectionPowerForPool(poolState);
  const ownedCount = Object.keys(poolState.owned).length;
  const catalog = unitsForPool(pool);

  const ssrProgress = Math.min(1, poolState.pity_ssr_count / GACHA_PITY_SSR);
  const urProgress = Math.min(1, poolState.pity_ur_count / GACHA_PITY_UR);

  const particles = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => ({
        id: i,
        left: 6 + ((i * 19) % 88),
        delay: (i % 6) * 0.4,
        dur: 3.5 + (i % 4) * 0.6,
      })),
    []
  );

  async function runSummon(count: 1 | 10) {
    if (pending || phase === "casting") return;
    skipRef.current = false;
    setPhase("casting");
    setCastToken((n) => n + 1);
    setRevealPulls(null);

    const started = Date.now();
    let pulls: SummonPullResult[] | null = null;
    try {
      const result = await Promise.resolve(onSummon(pool, count));
      pulls = Array.isArray(result) ? result : null;
    } catch {
      setPhase("idle");
      return;
    }

    while (!skipRef.current && Date.now() - started < 1200) {
      await new Promise((r) => window.setTimeout(r, 40));
    }

    const finalPulls = pulls || lastPulls || null;
    if (finalPulls && finalPulls.length > 0) {
      setRevealPulls(finalPulls);
      setPhase("reveal");
    } else {
      setPhase("idle");
    }
  }

  return (
    <div className="space-y-4 pb-28 sm:pb-24">
      {/* Pool switch */}
      <div className="grid grid-cols-2 gap-2">
        {(["ghost", "beast"] as const).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setPool(id)}
            className={cn(
              "rebirth-touch rounded-2xl border px-3 py-2.5 text-left transition",
              pool === id
                ? id === "ghost"
                  ? "border-violet-400/50 bg-violet-500/20 shadow-[0_0_20px_rgba(139,92,246,0.35)]"
                  : "border-rose-400/50 bg-rose-500/20 shadow-[0_0_20px_rgba(239,68,68,0.35)]"
                : "border-white/10 bg-black/25 text-white/60 hover:bg-white/5"
            )}
          >
            <p className="font-display text-sm font-semibold text-white">
              {POOL_META[id].title.replace("祭壇", "")}
            </p>
            <p className="mt-0.5 text-[11px] text-white/50">
              {id === "ghost" ? "Ghost Pool" : "Beast Pool"}
            </p>
          </button>
        ))}
      </div>

      {/* Altar */}
      <section
        className={cn(
          "rebirth-keep-glow relative overflow-hidden rounded-3xl border bg-[#070b14] p-3 sm:p-4",
          meta.glow
        )}
      >
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {particles.map((p) => (
            <motion.span
              key={p.id}
              className="absolute h-1 w-1 rounded-full bg-amber-200/80"
              style={{ left: `${p.left}%`, bottom: "-2%" }}
              animate={{ y: ["0%", "-120%"], opacity: [0, 1, 0] }}
              transition={{
                duration: p.dur,
                delay: p.delay,
                repeat: Infinity,
                ease: "linear",
              }}
            />
          ))}
        </div>

        <div className="relative z-10 flex items-start justify-between gap-2">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.2em] text-amber-300/80">
              SUMMON ALTAR
            </p>
            <h2 className="rebirth-title-glow font-display text-xl font-semibold sm:text-2xl">
              {meta.title}
            </h2>
            <p className="mt-1 text-xs text-white/55 sm:text-sm">{meta.blurb}</p>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="rebirth-touch shrink-0 gap-1 border-amber-400/30 bg-black/30 text-amber-100"
            onClick={() => setShowCodex((v) => !v)}
          >
            <BookOpen className="h-3.5 w-3.5" />
            圖鑑
          </Button>
        </div>

        <div className="relative mx-auto mt-2 aspect-square w-[min(100%,13.5rem)] sm:w-[min(100%,16rem)]">
          <motion.div
            key={`array-${pool}-${castToken}`}
            className="absolute inset-[8%] opacity-90"
            animate={{ rotate: 360 }}
            transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
          >
            <ArtSlot
              src={REBIRTH_ART.array}
              alt="召喚法陣"
              fallback={<ArrayCircleSvg className="h-full w-full" />}
            />
          </motion.div>
          <motion.div
            className="absolute inset-[28%]"
            animate={
              phase === "casting"
                ? { scale: [1, 1.08, 1], filter: ["brightness(1)", "brightness(1.4)", "brightness(1)"] }
                : { scale: 1 }
            }
            transition={{ duration: 0.9, repeat: phase === "casting" ? Infinity : 0 }}
          >
            <ArtSlot
              src={
                pool === "ghost"
                  ? REBIRTH_ART.trackGhost
                  : REBIRTH_ART.trackBeast
              }
              alt={meta.title}
              fallback={
                <TrackTotemSvg track={meta.track} className="h-full w-full" />
              }
            />
          </motion.div>
        </div>

        <div className="relative z-10 mt-2 space-y-1.5 text-center text-[11px] text-white/60 sm:text-xs">
          <p className="leading-relaxed">
            R {(GACHA_RATES.R * 100).toFixed(1)}% · SR{" "}
            {(GACHA_RATES.SR * 100).toFixed(1)}% · SSR{" "}
            {(GACHA_RATES.SSR * 100).toFixed(1)}% · UR{" "}
            {(GACHA_RATES.UR * 100).toFixed(1)}%
          </p>
          <p className="tabular-nums text-amber-100/80">
            可用資產 {Math.floor(assets).toLocaleString("zh-TW")} · 圖鑑戰力{" "}
            {Math.floor(power).toLocaleString("zh-TW")} · 收集 {ownedCount}/
            {catalog.length}
          </p>
        </div>
      </section>

      {/* Fixed pity + summon dock — always above bottom tab bar */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[3.85rem] z-30 px-3 sm:bottom-[4.5rem] sm:px-4">
        <div className="pointer-events-auto mx-auto w-full max-w-6xl space-y-2 rounded-2xl border border-amber-400/25 bg-[#0a0f1c]/95 p-2.5 shadow-[0_-10px_32px_rgba(0,0,0,0.55)] backdrop-blur">
          <PityBar
            label={`小保底 SSR+ · 還剩 ${cd.untilSsr} 抽`}
            detail={`${poolState.pity_ssr_count}/${GACHA_PITY_SSR}`}
            progress={ssrProgress}
            barClass="from-violet-400 to-fuchsia-500"
          />
          <PityBar
            label={`大保底 UR · 還剩 ${cd.untilUr} 抽`}
            detail={`${poolState.pity_ur_count}/${GACHA_PITY_UR}`}
            progress={urProgress}
            barClass="from-amber-300 to-orange-500"
          />
          <div className="grid grid-cols-2 gap-2">
            <Button
              className="rebirth-touch h-12 gap-1.5 bg-sky-500 text-base font-bold text-white hover:bg-sky-400"
              disabled={
                pending || phase === "casting" || assets < GACHA_SINGLE_COST
              }
              onClick={() => void runSummon(1)}
            >
              {pending && phase === "casting" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              召喚 1 次
            </Button>
            <Button
              className="rebirth-touch h-12 gap-1.5 bg-gradient-to-r from-amber-400 to-orange-500 text-base font-bold text-slate-950 hover:from-amber-300 hover:to-orange-400"
              disabled={
                pending || phase === "casting" || assets < GACHA_TEN_COST
              }
              onClick={() => void runSummon(10)}
            >
              {pending && phase === "casting" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              十連召喚
            </Button>
          </div>
          <p className="text-center text-[11px] text-white/45">
            單抽 {GACHA_SINGLE_COST}／十連 {GACHA_TEN_COST}（消耗本系資產）
          </p>
        </div>
      </div>

      {/* Codex */}
      {showCodex ? (
        <CollectionCodex pool={pool} owned={poolState.owned} />
      ) : null}

      {/* Recent results (idle strip) */}
      {phase === "idle" && lastPulls && lastPulls.length > 0 ? (
        <ResultWall
          title="最近召喚"
          pulls={lastPulls}
          compact
          onClose={null}
        />
      ) : null}

      {/* Casting overlay */}
      <AnimatePresence>
        {phase === "casting" ? (
          <motion.div
            className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-slate-950/80 px-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="relative h-56 w-56 sm:h-72 sm:w-72"
              animate={{ rotate: 360 }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "linear" }}
            >
              <ArrayCircleSvg className="h-full w-full drop-shadow-[0_0_24px_rgba(245,158,11,0.55)]" />
            </motion.div>
            <p className="rebirth-title-glow mt-6 font-display text-2xl font-semibold">
              法陣蓄力中…
            </p>
            <p className="mt-2 text-sm text-white/60">星芒匯聚，契約即將簽下</p>
            <Button
              className="rebirth-touch mt-6 border border-white/20 bg-white/10 text-white hover:bg-white/15"
              variant="outline"
              onClick={() => {
                skipRef.current = true;
              }}
            >
              略過動畫
            </Button>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Reveal wall */}
      <AnimatePresence>
        {phase === "reveal" && revealPulls ? (
          <ResultWall
            title="召喚結果"
            pulls={revealPulls}
            onClose={() => {
              setPhase("idle");
              setRevealPulls(null);
            }}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function PityBar({
  label,
  detail,
  progress,
  barClass,
}: {
  label: string;
  detail: string;
  progress: number;
  barClass: string;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-white/80">{label}</span>
        <span className="tabular-nums text-white/45">{detail}</span>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-black/45 ring-1 ring-white/10">
        <motion.div
          className={cn("h-full rounded-full bg-gradient-to-r", barClass)}
          initial={false}
          animate={{ width: `${Math.max(4, progress * 100)}%` }}
          transition={{ type: "spring", stiffness: 120, damping: 18 }}
        />
      </div>
    </div>
  );
}

function ResultWall({
  title,
  pulls,
  compact,
  onClose,
}: {
  title: string;
  pulls: SummonPullResult[];
  compact?: boolean;
  onClose: (() => void) | null;
}) {
  const content = (
    <div
      className={cn(
        "rebirth-keep-glow rebirth-glow-gold rounded-3xl border border-amber-400/30 bg-[#0a0f1c] p-4 shadow-2xl",
        !compact && "max-h-[85dvh] w-full max-w-3xl overflow-y-auto"
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="rebirth-title-glow font-display text-xl font-semibold">
          {title}
        </h3>
        {onClose ? (
          <button
            type="button"
            className="rebirth-touch rounded-lg p-2 text-white/70 hover:bg-white/10"
            onClick={onClose}
            aria-label="關閉"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>
      <ul
        className={cn(
          "grid gap-3",
          pulls.length === 1
            ? "mx-auto max-w-[11rem] grid-cols-1"
            : "grid-cols-2 sm:grid-cols-3 md:grid-cols-5"
        )}
      >
        {pulls.map((p, i) => (
          <motion.li
            key={`${p.unit.id}-${i}`}
            initial={compact ? false : { opacity: 0, y: 16, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: compact ? 0 : i * 0.05, type: "spring", stiffness: 260, damping: 20 }}
          >
            <RarityFrame
              rarity={p.rarity}
              className={cn(
                "rebirth-keep-glow",
                (p.rarity === "UR" || p.rarity === "SSR") && "scale-[1.02]"
              )}
            >
              <div className="relative p-2">
                {(p.rarity === "UR" || p.rarity === "SSR") && (
                  <span className="absolute right-1.5 top-1.5 z-10 rounded bg-gradient-to-r from-amber-300 to-orange-400 px-1.5 py-0.5 text-[9px] font-black text-slate-950">
                    {p.rarity}
                  </span>
                )}
                <div className="mx-auto h-28 w-20 sm:h-32 sm:w-24">
                  <ArtSlot
                    src={unitArtPath(p.unit.pool, p.unit.id)}
                    alt={p.unit.name}
                    fallback={
                      <TrackTotemSvg
                        track={p.unit.pool === "beast" ? "beast" : "ghost"}
                        className="h-full w-full"
                      />
                    }
                  />
                </div>
                <p className="mt-1 truncate text-center text-xs font-semibold text-white">
                  {p.unit.name}
                </p>
                <p className="text-center text-[10px] text-amber-100/70">
                  ★{p.newStars}
                  {p.isNew ? " · NEW" : " · 升星"}
                  {p.pityForced !== "none" ? " · 保底" : ""}
                </p>
              </div>
            </RarityFrame>
          </motion.li>
        ))}
      </ul>
      {onClose ? (
        <Button
          className="rebirth-touch mt-4 w-full bg-amber-400 font-semibold text-slate-950 hover:bg-amber-300"
          onClick={onClose}
        >
          確認收下
        </Button>
      ) : null}
    </div>
  );

  if (compact) return content;

  return (
    <motion.div
      className="fixed inset-0 z-[75] flex items-end justify-center bg-slate-950/75 p-3 sm:items-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {content}
    </motion.div>
  );
}

function CollectionCodex({
  pool,
  owned,
}: {
  pool: GachaPoolId;
  owned: Record<string, { stars: number; copies: number }>;
}) {
  const units = unitsForPool(pool);
  return (
    <section className="rebirth-game-card rebirth-keep-glow rebirth-glow-violet p-4">
      <h3 className="font-display text-lg text-white">
        {pool === "ghost" ? "御鬼圖鑑" : "御獸圖鑑"}
      </h3>
      <p className="mt-1 text-xs text-white/55">
        長線養成：星級與複本提升戰力，轉生後圖鑑保留
      </p>
      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
        {units.map((unit) => {
          const have = owned[unit.id];
          const power = have
            ? unitCombatPower(unit, have)
            : GACHA_POWER_BY_RARITY[unit.rarity];
          return (
            <li key={unit.id} className={cn(!have && "opacity-45")}>
              <RarityFrame rarity={unit.rarity as GachaRarity}>
                <div className="p-2">
                  <div className="mx-auto h-24 w-16">
                    <ArtSlot
                      src={unitArtPath(pool, unit.id)}
                      alt={unit.name}
                      fallback={
                        <TrackTotemSvg
                          track={pool === "beast" ? "beast" : "ghost"}
                          className={cn(
                            "h-full w-full",
                            !have && "grayscale"
                          )}
                        />
                      }
                    />
                  </div>
                  <p className="mt-1 truncate text-center text-[11px] font-semibold text-white">
                    {have ? unit.name : "？？？"}
                  </p>
                  <p className="text-center text-[10px] text-white/50">
                    {have
                      ? `★${have.stars} · 戰力 ${Math.floor(power)}`
                      : `未擁有 · ${unit.rarity}`}
                  </p>
                </div>
              </RarityFrame>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
