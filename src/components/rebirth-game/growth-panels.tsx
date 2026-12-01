"use client";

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

export function GrowthPanels({
  save,
  rates,
  breakthrough,
  prestigePreview,
  breakthroughList,
  disabled,
  lastPulls,
  onUpgrade,
  onBreakthrough,
  onPrestige,
  onTalent,
  onSummon,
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
  onUpgrade: (track: TrackId) => void;
  onBreakthrough: () => void;
  onPrestige: () => void;
  onTalent: (track: TrackId) => void;
  onSummon: (pool: GachaPoolId, count: 1 | 10) => void;
}) {
  const levels = levelsMap(save.state);
  const nextReq =
    breakthrough?.requirement ||
    breakthroughList.find((r) => r.toStage === save.realmStage + 1);

  return (
    <section className="rounded-3xl border border-white/10 bg-[#0b1224]/80 p-4 md:p-5">
      <Tabs defaultValue="upgrade">
        <TabsList className="mb-4 h-auto w-full flex-wrap justify-start gap-1 bg-white/5 p-1">
          <TabsTrigger value="upgrade" className="data-[state=active]:bg-amber-400 data-[state=active]:text-slate-950">
            三系升級
          </TabsTrigger>
          <TabsTrigger value="realm" className="data-[state=active]:bg-amber-400 data-[state=active]:text-slate-950">
            境界／轉生
          </TabsTrigger>
          <TabsTrigger value="talent" className="data-[state=active]:bg-amber-400 data-[state=active]:text-slate-950">
            轉生天賦樹
          </TabsTrigger>
          <TabsTrigger value="summon" className="data-[state=active]:bg-amber-400 data-[state=active]:text-slate-950">
            召喚抽卡
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upgrade" className="mt-0">
          <div className="grid gap-3 md:grid-cols-3">
            {TRACK_IDS.map((track) => {
              const level = levels[track];
              const cost = upgradeCost({ track, level });
              const assets =
                track === "wealth"
                  ? save.state.wealthAssets
                  : track === "ghost"
                    ? save.state.ghostAssets
                    : save.state.beastAssets;
              return (
                <div
                  key={track}
                  className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
                >
                  <p className="text-xs text-white/50">{TRACK_LABELS[track]}系統</p>
                  <h3 className="mt-1 font-display text-xl text-white">
                    Lv.{level}
                  </h3>
                  <p className="mt-2 text-sm text-white/65">
                    產出 {formatBigNumber(rates?.[track] ?? 0)}/秒
                  </p>
                  <p className="mt-1 text-sm tabular-nums text-amber-200">
                    持有 {formatBigNumber(assets)}
                  </p>
                  <Button
                    className="mt-4 w-full bg-white text-slate-950 hover:bg-amber-200"
                    disabled={disabled}
                    onClick={() => onUpgrade(track)}
                  >
                    升級 · {formatBigNumber(cost)}
                  </Button>
                </div>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="realm" className="mt-0 space-y-4">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <h3 className="font-display text-lg text-white">境界突破</h3>
            <p className="mt-1 text-sm text-white/60">
              目前：{save.title}（{save.realmStage}/5）
            </p>
            {nextReq ? (
              <ul className="mt-3 space-y-1 text-sm text-white/70">
                <li>目標境界：{nextReq.title}</li>
                <li>
                  轉生次數 ≥ {nextReq.minPrestige}（目前 {save.prestigeCount}）
                </li>
                <li>
                  總分 ≥ {formatBigNumber(nextReq.minTotalScore)}
                </li>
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
              className="mt-4 bg-rose-500 text-white hover:bg-rose-400"
              disabled={disabled || !breakthrough?.ok}
              onClick={onBreakthrough}
            >
              一鍵突破
            </Button>
          </div>

          <div className="rounded-2xl border border-amber-400/20 bg-amber-400/5 p-4">
            <h3 className="font-display text-lg text-amber-100">二次重生（轉生）</h3>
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
              className="mt-4 bg-amber-400 text-slate-950 hover:bg-amber-300"
              disabled={disabled || !prestigePreview?.ok}
              onClick={onPrestige}
            >
              確認二次重生
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="talent" className="mt-0">
          <p className="mb-3 text-sm text-white/60">
            消耗轉生點 PP 永久強化三系。目前 PP：
            <span className="ml-1 font-semibold text-amber-200">
              {formatBigNumber(save.prestigePoints)}
            </span>
          </p>
          <div className="grid gap-3 md:grid-cols-3">
            {TRACK_IDS.map((track) => {
              const level = save.talents[track];
              const cost = talentUpgradeCost(level);
              return (
                <div
                  key={track}
                  className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
                >
                  <h3 className="font-display text-lg text-white">
                    {TRACK_LABELS[track]}天賦
                  </h3>
                  <p className="mt-1 text-sm text-white/55">Lv.{level}</p>
                  <p className="mt-2 text-xs leading-relaxed text-white/65">
                    {talentEffectBlurb(track, level)}
                  </p>
                  <Button
                    className="mt-4 w-full"
                    variant="secondary"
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

        <TabsContent value="summon" className="mt-0">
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
    <div className="rounded-xl border border-white/10 bg-black/20 px-3 py-2">
      <p className="text-[11px] text-white/45">{label}</p>
      <p className="mt-1 text-sm text-white">{value}</p>
    </div>
  );
}
