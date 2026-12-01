"use client";

import { formatBigNumber, totalAssets, type TrackId } from "@/lib/rebirth-game";
import type { LocalSave } from "@/components/rebirth-game/types";
import { GameArtImg } from "@/components/rebirth-game/art/game-art-img";
import {
  SCORE_CARD_ART,
  type ScoreArtKey,
} from "@/components/rebirth-game/art/game-art";
import { cn } from "@/lib/utils";

export function ScoreCardsStrip({
  save,
  rates,
  compact = false,
}: {
  save: LocalSave;
  rates: Record<TrackId, number> | null;
  compact?: boolean;
}) {
  const items: {
    key: ScoreArtKey;
    value: number;
    rate: number;
    glow: string;
  }[] = [
    {
      key: "wealth",
      value: save.state.wealthAssets,
      rate: rates?.wealth ?? 0,
      glow: "rebirth-glow-gold",
    },
    {
      key: "ghost",
      value: save.state.ghostAssets,
      rate: rates?.ghost ?? 0,
      glow: "rebirth-glow-violet",
    },
    {
      key: "beast",
      value: save.state.beastAssets,
      rate: rates?.beast ?? 0,
      glow: "rebirth-glow-crimson",
    },
    {
      key: "total",
      value: totalAssets(save.state),
      rate:
        (rates?.wealth ?? 0) + (rates?.ghost ?? 0) + (rates?.beast ?? 0),
      glow: "rebirth-glow-gold",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-1.5 sm:gap-2 lg:grid-cols-4">
      {items.map((item) => {
        const art = SCORE_CARD_ART[item.key];
        return (
          <div
            key={item.key}
            className={cn(
              "relative overflow-hidden rounded-xl border border-white/10 sm:rounded-2xl",
              item.glow,
              compact ? "min-h-[4.5rem]" : "rebirth-score-card min-h-[5.5rem]"
            )}
          >
            <GameArtImg
              src={art.background}
              alt=""
              className="absolute inset-0 h-full w-full"
              imgClassName="object-cover"
              fallback={<span className="absolute inset-0 bg-[#12182a]" />}
            />
            <div className="relative z-10 flex h-full items-start gap-2 p-2 sm:p-3">
              <GameArtImg
                src={art.icon}
                alt={art.label}
                className="h-9 w-9 shrink-0 rounded-lg shadow-md sm:h-10 sm:w-10"
                fallback={
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-black/40 text-xs text-amber-100 sm:h-10 sm:w-10">
                    {art.label.slice(0, 1)}
                  </span>
                }
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[10px] tracking-wide text-white/70 sm:text-[11px]">
                  {art.label}
                </p>
                <p
                  className={cn(
                    "mt-0.5 font-display font-semibold tabular-nums text-white",
                    compact ? "text-base sm:text-lg" : "text-lg sm:text-xl"
                  )}
                >
                  {formatBigNumber(item.value)}
                </p>
                <p className="mt-0.5 text-[10px] tabular-nums text-white/55 sm:text-[11px]">
                  +{formatBigNumber(item.rate)}/秒
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
