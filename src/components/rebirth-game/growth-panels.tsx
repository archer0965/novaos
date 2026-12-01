"use client";

import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  formatBigNumber,
  levelsMap,
  talentEffectBlurb,
  talentUpgradeCost,
  TRACK_IDS,
  TRACK_LABELS,
  upgradeCost,
  type BreakthroughRequirement,
  type TrackId,
} from "@/lib/rebirth-game";
import type { LocalSave } from "@/components/rebirth-game/types";
import { SummonPanel } from "@/components/rebirth-game/summon-panel";
import type { GachaPoolId, SummonPullResult } from "@/lib/rebirth-game";
import { cn } from "@/lib/utils";
import type { CelebrationKind } from "@/components/rebirth-game/celebration-fx";

const TAB_TRIGGER =
  "rebirth-touch shrink-0 border border-transparent data-[state=active]:border-amber-300/50 data-[state=active]:bg-amber-400 data-[state=active]:text-slate-950 data-[state=active]:shadow-[0_0_18px_rgba(245,158,11,0.35)]";

const TRACK_THEME: Record<
  TrackId,
  { glow: string; bar: string; badge: string; accent: string }
> = {
  wealth: {
    glow: "rebirth-glow-gold",
    bar: "bg-gradient-to-r from-amber-400 to-orange-500",
    badge: "bg-amber-400 text-slate-950",
    accent: "text-amber-200",
  },
  ghost: {
    glow: "rebirth-glow-violet",
    bar: "bg-gradient-to-r from-violet-400 to-fuchsia-500",
    badge: "bg-violet-400 text-slate-950",
    accent: "text-violet-200",
  },
  beast: {
    glow: "rebirth-glow-crimson",
    bar: "bg-gradient-to-r from-rose-400 to-red-500",
    badge: "bg-rose-400 text-slate-950",
    accent: "text-rose-200",
  },
};

export function GrowthPanels({
  save,
  rates,
  breakthrough,
  prestigePreview,
  breakthroughList,
  disabled,
  lastPulls,
  embedded,
  onUpgrade,
  onBreakthrough,
  onPrestige,
  onTalent,
  onSummon,
  onCelebrate,
}: {
  save: LocalSave;
  rates: Record<TrackId, number> | null;
  breakthrough: {
    ok: boolean;
    reason?: string;
    requirement?: BreakthroughRequirement;
  } | null;
  prestigePreview: {
    ok: boolean;
    reason?: string;
    points: number;
    pointsWithTalent: number;
  } | null;
  breakthroughList: BreakthroughRequirement[];
  disabled?: boolean;
  lastPulls?: SummonPullResult[] | null;
  embedded?: boolean;
  onUpgrade: (track: TrackId) => void;
  onBreakthrough: () => void;
  onPrestige: () => void;
  onTalent: (track: TrackId) => void;
  onSummon: (pool: GachaPoolId, count: 1 | 10) => void;
  onCelebrate?: (
    kind: CelebrationKind,
    title: string,
    subtitle?: string
  ) => void;
}) {
  const levels = levelsMap(save.state);
  const nextReq =
    breakthrough?.requirement ||
    breakthroughList.find((r) => r.toStage === save.realmStage + 1);

  return (
    <section
      className={
        embedded
          ? "min-w-0"
          : "rebirth-panel rebirth-keep-glow rebirth-glow-violet rounded-2xl bg-[#0e1424]/90 p-3 sm:rounded-3xl sm:p-4 md:p-5"
      }
    >
      <Tabs defaultValue="upgrade">
        <TabsList className="rebirth-tab-strip mb-4 h-auto bg-black/30 p-1">
          <TabsTrigger value="upgrade" className={TAB_TRIGGER}>
            三系卡牌
          </TabsTrigger>
          <TabsTrigger value="realm" className={TAB_TRIGGER}>
            <span className="sm:hidden">境界</span>
            <span className="hidden sm:inline">境界／轉生</span>
          </TabsTrigger>
          <TabsTrigger value="talent" className={TAB_TRIGGER}>
            <span className="sm:hidden">天賦</span>
            <span className="hidden sm:inline">轉生天賦樹</span>
          </TabsTrigger>
          <TabsTrigger value="summon" className={TAB_TRIGGER}>
            <span className="sm:hidden">召喚</span>
            <span className="hidden sm:inline">召喚抽卡</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upgrade" className="mt-0 min-h-[12rem] outline-none">
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {TRACK_IDS.map((track) => {
              const level = levels[track];
              const cost = upgradeCost({ track, level });
              const assets =
                track === "wealth"
                  ? save.state.wealthAssets
                  : track === "ghost"
                    ? save.state.ghostAssets
                    : save.state.beastAssets;
              const progress = Math.min(1, cost > 0 ? assets / cost : 1);
              const theme = TRACK_THEME[track];
              return (
                <motion.div
                  key={track}
                  whileHover={{ y: -2 }}
                  className={cn(
                    "rebirth-game-card rebirth-keep-glow p-4",
                    theme.glow
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-white/55">
                        {TRACK_LABELS[track]}卡牌
                      </p>
                      <h3 className="mt-1 font-display text-xl text-white">
                        {TRACK_LABELS[track]}系統
                      </h3>
                    </div>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-1 text-xs font-black tabular-nums",
                        theme.badge
                      )}
                    >
                      Lv.{level}
                    </span>
                  </div>
                  <p className={cn("mt-3 text-sm tabular-nums", theme.accent)}>
                    產出倍率 {formatBigNumber(rates?.[track] ?? 0)}/秒
                  </p>
                  <p className="mt-1 text-sm tabular-nums text-white/70">
                    持有 {formatBigNumber(assets)}
                  </p>
                  <div className="mt-3">
                    <div className="mb-1 flex justify-between text-[10px] text-white/45">
                      <span>升級進度</span>
                      <span>{Math.floor(progress * 100)}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-black/40">
                      <motion.div
                        className={cn("h-full rounded-full", theme.bar)}
                        initial={false}
                        animate={{ width: `${progress * 100}%` }}
                        transition={{ type: "spring", stiffness: 120, damping: 20 }}
                      />
                    </div>
                  </div>
                  <Button
                    className="rebirth-touch mt-4 w-full bg-gradient-to-r from-amber-300 to-amber-500 font-semibold text-slate-950 hover:from-amber-200 hover:to-amber-400"
                    disabled={disabled}
                    onClick={() => {
                      onUpgrade(track);
                      onCelebrate?.(
                        "upgrade",
                        `${TRACK_LABELS[track]}升級！`,
                        `消耗 ${formatBigNumber(cost)} · 邁向下一階`
                      );
                    }}
                  >
                    升級 · {formatBigNumber(cost)}
                  </Button>
                </motion.div>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="realm" className="mt-0 min-h-[12rem] space-y-4 outline-none">
          <div className="rebirth-game-card rebirth-glow-crimson rebirth-keep-glow p-4">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-lg text-white">境界突破</h3>
              <span className="rebirth-realm-badge">【{save.title}】</span>
            </div>
            <p className="mt-1 text-sm text-white/60">
              目前境界 {save.realmStage}/5
            </p>
            {nextReq ? (
              <ul className="mt-3 space-y-1 text-sm text-white/70">
                <li>目標境界：{nextReq.title}</li>
                <li>
                  轉生次數 ≥ {nextReq.minPrestige}（目前 {save.prestigeCount}）
                </li>
                <li>總分 ≥ {formatBigNumber(nextReq.minTotalScore)}</li>
                <li>
                  突破材料 ≥ {nextReq.materialsRequired}（目前{" "}
                  {save.state.breakthroughMaterials}）
                </li>
              </ul>
            ) : (
              <p className="mt-3 text-sm text-emerald-300">已達最高境界。</p>
            )}
            {!breakthrough?.ok && breakthrough?.reason ? (
              <p className="mt-2 text-xs text-rose-300">{breakthrough.reason}</p>
            ) : null}
            <Button
              className="rebirth-touch mt-4 bg-gradient-to-r from-rose-500 to-fuchsia-500 text-white hover:from-rose-400 hover:to-fuchsia-400"
              disabled={disabled || !breakthrough?.ok}
              onClick={() => {
                onBreakthrough();
                onCelebrate?.(
                  "breakthrough",
                  "境界突破！",
                  nextReq ? `晉升【${nextReq.title}】` : "天劫散去"
                );
              }}
            >
              一鍵突破
            </Button>
          </div>

          <div className="rebirth-game-card rebirth-glow-gold rebirth-keep-glow p-4">
            <h3 className="rebirth-title-glow font-display text-lg font-semibold">
              二次重生（轉生）
            </h3>
            <p className="mt-1 text-sm text-white/65">
              重置三系等級與資產，保留天賦／材料／通行證加速，並獲得 PP。
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <Stat
                label="預估本次 PP"
                value={String(prestigePreview?.pointsWithTalent ?? 0)}
              />
              <Stat
                label="冷卻／狀態"
                value={
                  prestigePreview?.ok
                    ? "可轉生"
                    : prestigePreview?.reason || "—"
                }
              />
            </div>
            <Button
              className="rebirth-touch mt-4 bg-amber-400 font-semibold text-slate-950 hover:bg-amber-300"
              disabled={disabled || !prestigePreview?.ok}
              onClick={() => {
                onPrestige();
                onCelebrate?.(
                  "prestige",
                  "二次重生！",
                  `預計獲得 ${prestigePreview?.pointsWithTalent ?? 0} PP`
                );
              }}
            >
              確認二次重生
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="talent" className="mt-0 min-h-[12rem] outline-none">
          <p className="mb-3 text-sm text-white/60">
            消耗轉生點 PP 永久強化三系。目前 PP：
            <span className="ml-1 font-semibold tabular-nums text-amber-200">
              {formatBigNumber(save.prestigePoints)}
            </span>
          </p>
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {TRACK_IDS.map((track) => {
              const level = save.talents[track];
              const cost = talentUpgradeCost(level);
              const theme = TRACK_THEME[track];
              return (
                <div
                  key={track}
                  className={cn(
                    "rebirth-game-card rebirth-keep-glow p-4",
                    theme.glow
                  )}
                >
                  <h3 className="font-display text-lg text-white">
                    {TRACK_LABELS[track]}天賦
                  </h3>
                  <p className="mt-1 text-sm tabular-nums text-white/55">
                    Lv.{level}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-white/65">
                    {talentEffectBlurb(track, level)}
                  </p>
                  <Button
                    className="rebirth-touch mt-4 w-full border border-white/15 bg-white/10 text-white hover:bg-white/15"
                    disabled={disabled}
                    onClick={() => onTalent(track)}
                  >
                    升級 · {cost} PP
                  </Button>
                </div>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="summon" className="mt-0 min-h-[12rem] outline-none">
          <SummonPanel
            save={save}
            pending={disabled}
            lastPulls={lastPulls}
            onSummon={onSummon}
          />
        </TabsContent>
      </Tabs>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-amber-400/20 bg-black/30 px-3 py-2">
      <p className="text-[11px] text-white/45">{label}</p>
      <p className="mt-1 break-words text-sm text-amber-100">{value}</p>
    </div>
  );
}
