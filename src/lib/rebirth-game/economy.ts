import {
  BASE_PRODUCTION,
  BASE_UPGRADE_COST,
  PRODUCTION_GROWTH,
  SEASON_PASS_BUFF_MULTIPLIER,
  TRACK_IDS,
  UPGRADE_COST_GROWTH,
  type TrackId,
} from "@/lib/rebirth-game/constants";
import { clampNonNegative, safePow, sanitizeNumber } from "@/lib/rebirth-game/bignum";
import type { TalentLevels } from "@/lib/rebirth-game/game-state";

/**
 * 產出公式：B * (1.15 ^ level) * prestigeMultiplier * buffMultiplier
 */
export function productionRate(input: {
  track: TrackId;
  level: number;
  prestigeMultiplier?: number;
  buffMultiplier?: number;
  base?: number;
}): number {
  const level = Math.max(0, Math.floor(sanitizeNumber(input.level, 0)));
  const base = sanitizeNumber(
    input.base ?? BASE_PRODUCTION[input.track],
    BASE_PRODUCTION[input.track]
  );
  const prestige = Math.max(
    0,
    sanitizeNumber(input.prestigeMultiplier, 1)
  );
  const buff = Math.max(0, sanitizeNumber(input.buffMultiplier, 1));
  return (
    base * safePow(PRODUCTION_GROWTH, level) * prestige * buff
  );
}

/**
 * 升級成本：baseCost * (1.18 ^ level)
 */
export function upgradeCost(input: {
  track: TrackId;
  level: number;
  baseCost?: number;
}): number {
  const level = Math.max(0, Math.floor(sanitizeNumber(input.level, 0)));
  const base = sanitizeNumber(
    input.baseCost ?? BASE_UPGRADE_COST[input.track],
    BASE_UPGRADE_COST[input.track]
  );
  return base * safePow(UPGRADE_COST_GROWTH, level);
}

/** 每點轉生天賦約 +5% 該系產出 */
export function talentMultiplier(
  talents: TalentLevels,
  track: TrackId
): number {
  const level = Math.max(0, Math.floor(sanitizeNumber(talents[track], 0)));
  return 1 + level * 0.05;
}

/** 轉生點數 PP 轉成全域倍率：1 + prestigePoints * 0.02 */
export function prestigeMultiplierFromPoints(prestigePoints: number): number {
  return 1 + Math.max(0, sanitizeNumber(prestigePoints, 0)) * 0.02;
}

export function resolveBuffMultiplier(input: {
  seasonPassActive?: boolean;
  extraBuff?: number;
}): number {
  const extra = Math.max(0, sanitizeNumber(input.extraBuff, 1));
  const season = input.seasonPassActive ? SEASON_PASS_BUFF_MULTIPLIER : 1;
  return Math.max(0, season * extra);
}

export function totalProductionPerSecond(input: {
  levels: Record<TrackId, number>;
  talents: TalentLevels;
  prestigePoints: number;
  seasonPassActive?: boolean;
  extraBuff?: number;
}): number {
  const prestigeMul = prestigeMultiplierFromPoints(input.prestigePoints);
  const buff = resolveBuffMultiplier({
    seasonPassActive: input.seasonPassActive,
    extraBuff: input.extraBuff,
  });
  let total = 0;
  for (const track of TRACK_IDS) {
    total += productionRate({
      track,
      level: input.levels[track] || 0,
      prestigeMultiplier: prestigeMul * talentMultiplier(input.talents, track),
      buffMultiplier: buff,
    });
  }
  return clampNonNegative(total);
}
