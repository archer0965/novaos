"use client";

import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  GACHA_PITY_SSR,
  GACHA_PITY_UR,
  GACHA_RATES,
  GACHA_SINGLE_COST,
  GACHA_TEN_COST,
  collectionPowerForPool,
  createDefaultGachaState,
  normalizeGachaState,
  pityCountdown,
  unitsForPool,
  type GachaPoolId,
  type SummonPullResult,
} from "@/lib/rebirth-game";
import type { LocalSave } from "@/components/rebirth-game/types";
import { ArtSlot } from "@/components/rebirth-game/art/art-slot";
import { unitArtPath } from "@/components/rebirth-game/art/paths";
import { RarityFrame } from "@/components/rebirth-game/art/rarity-frame";
import { TrackTotemSvg } from "@/components/rebirth-game/art/svg-totems";
import { cn } from "@/lib/utils";

export function SummonPanel({
  save,
  pending,
  lastPulls,
  onSummon,
}: {
  save: LocalSave;
  pending?: boolean;
  lastPulls?: SummonPullResult[] | null;
  onSummon: (pool: GachaPoolId, count: 1 | 10) => void;
}) {
  const gacha = normalizeGachaState(
    save.state.gacha ?? createDefaultGachaState()
  );

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-white/70">
        <p className="font-medium text-white">召喚機率與保底</p>
        <p className="mt-1">
          R {(GACHA_RATES.R * 100).toFixed(1)}% · SR{" "}
          {(GACHA_RATES.SR * 100).toFixed(1)}% · SSR{" "}
          {(GACHA_RATES.SSR * 100).toFixed(1)}% · UR{" "}
          {(GACHA_RATES.UR * 100).toFixed(1)}%
        </p>
        <p className="mt-1">
          小保底：每 {GACHA_PITY_SSR} 抽必出 SSR 以上；大保底：每{" "}
          {GACHA_PITY_UR} 抽必出 UR（抽到 UR 重置 UR 計數）。轉生後圖鑑與保底保留。
        </p>
        <p className="mt-1 text-xs text-white/45">
          單抽 {GACHA_SINGLE_COST}／十連 {GACHA_TEN_COST}（消耗對應系資產）
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <PoolCard
          pool="ghost"
          title="御鬼召喚"
          assets={save.state.ghostAssets}
          power={collectionPowerForPool(gacha.ghost)}
          pitySsr={gacha.ghost.pity_ssr_count}
          pityUr={gacha.ghost.pity_ur_count}
          ownedCount={Object.keys(gacha.ghost.owned).length}
          catalogSize={unitsForPool("ghost").length}
          pending={pending}
          onSummon={onSummon}
        />
        <PoolCard
          pool="beast"
          title="御獸召喚"
          assets={save.state.beastAssets}
          power={collectionPowerForPool(gacha.beast)}
          pitySsr={gacha.beast.pity_ssr_count}
          pityUr={gacha.beast.pity_ur_count}
          ownedCount={Object.keys(gacha.beast.owned).length}
          catalogSize={unitsForPool("beast").length}
          pending={pending}
          onSummon={onSummon}
        />
      </div>

      {lastPulls && lastPulls.length > 0 ? (
        <div className="rounded-2xl border border-amber-400/20 bg-[#070d1c] p-4">
          <p className="rebirth-title-glow font-display text-lg font-semibold">
            本次召喚結果
          </p>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {lastPulls.map((p, i) => (
              <li key={`${p.unit.id}-${i}`}>
                <RarityFrame rarity={p.rarity} className="rebirth-keep-glow">
                  <div className="p-2">
                    <div className="mx-auto h-28 w-20">
                      <ArtSlot
                        src={unitArtPath(poolFromUnit(p), p.unit.id)}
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
                    <p className="text-center text-[10px] text-white/55">
                      ★{p.newStars}
                      {p.isNew ? " · NEW" : ""}
                      {p.pityForced !== "none" ? " · 保底" : ""}
                    </p>
                  </div>
                </RarityFrame>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function poolFromUnit(p: SummonPullResult): GachaPoolId {
  return p.unit.pool === "beast" ? "beast" : "ghost";
}

function PoolCard({
  pool,
  title,
  assets,
  power,
  pitySsr,
  pityUr,
  ownedCount,
  catalogSize,
  pending,
  onSummon,
}: {
  pool: GachaPoolId;
  title: string;
  assets: number;
  power: number;
  pitySsr: number;
  pityUr: number;
  ownedCount: number;
  catalogSize: number;
  pending?: boolean;
  onSummon: (pool: GachaPoolId, count: 1 | 10) => void;
}) {
  const cd = pityCountdown({
    pity_ssr_count: pitySsr,
    pity_ur_count: pityUr,
    owned: {},
  });
  return (
    <div
      className={cn(
        "rebirth-game-card rebirth-keep-glow p-4",
        pool === "ghost" ? "rebirth-glow-violet" : "rebirth-glow-crimson"
      )}
    >
      <div className="mb-2 h-24 w-20">
        <TrackTotemSvg
          track={pool === "beast" ? "beast" : "ghost"}
          className="h-full w-full"
        />
      </div>
      <p className="font-display text-lg text-white">{title}</p>
      <p className="mt-1 break-words text-xs tabular-nums text-white/55">
        可用資產 {Math.floor(assets).toLocaleString("zh-TW")} · 圖鑑戰力{" "}
        {Math.floor(power).toLocaleString("zh-TW")} · 收集 {ownedCount}/
        {catalogSize}
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2 text-center text-xs">
        <div className="rounded-xl bg-violet-500/15 px-2 py-2 text-violet-100">
          小保底還有
          <p className="text-lg font-semibold tabular-nums text-violet-200">
            {cd.untilSsr}
          </p>
          抽（計數 {pitySsr}/{GACHA_PITY_SSR}）
        </div>
        <div className="rounded-xl bg-amber-500/15 px-2 py-2 text-amber-100">
          大保底還有
          <p className="text-lg font-semibold tabular-nums text-amber-200">
            {cd.untilUr}
          </p>
          抽（計數 {pityUr}/{GACHA_PITY_UR}）
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        <Button
          className="rebirth-touch flex-1 bg-sky-500 text-white hover:bg-sky-400"
          disabled={pending || assets < GACHA_SINGLE_COST}
          onClick={() => onSummon(pool, 1)}
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          單抽
        </Button>
        <Button
          className="rebirth-touch flex-1 bg-amber-400 text-slate-950 hover:bg-amber-300"
          disabled={pending || assets < GACHA_TEN_COST}
          onClick={() => onSummon(pool, 10)}
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          十連
        </Button>
      </div>
    </div>
  );
}
