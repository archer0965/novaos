import {
  PRESTIGE_ASSET_DIVISOR,
  PRESTIGE_COOLDOWN_MS,
  PRESTIGE_EXPONENT,
  type TrackId,
} from "@/lib/rebirth-game/constants";
import {
  clampNonNegative,
  safePow,
  sanitizeNumber,
} from "@/lib/rebirth-game/bignum";
import {
  createDefaultGachaState,
  normalizeGachaState,
} from "@/lib/rebirth-game/gacha";
import {
  createDefaultGameState,
  normalizeTalentLevels,
  totalAssets,
  type RebirthGameState,
  type TalentLevels,
} from "@/lib/rebirth-game/game-state";

/**
 * 轉生 PP：floor((totalAssets / 1e10) ^ 0.2)
 * 天賦加成：各系天賦每級額外 +2% PP（加總後再 floor）
 */
export function computePrestigePoints(
  totalAssetValue: number,
  talents?: TalentLevels
): number {
  const assets = clampNonNegative(totalAssetValue, 0);
  if (assets <= 0) return 0;
  const ratio = assets / PRESTIGE_ASSET_DIVISOR;
  const base = safePow(ratio, PRESTIGE_EXPONENT);
  const talentBonus = talents
    ? 1 +
      (talents.wealth + talents.ghost + talents.beast) * 0.02
    : 1;
  const points = Math.floor(base * Math.max(0, talentBonus));
  return Number.isFinite(points) ? Math.max(0, points) : 0;
}

export function prestigeCooldownRemainingMs(
  lastPrestigeAt: string | null | undefined,
  now = Date.now()
): number {
  if (!lastPrestigeAt) return 0;
  const last = Date.parse(lastPrestigeAt);
  if (!Number.isFinite(last)) return 0;
  const elapsed = now - last;
  return Math.max(0, PRESTIGE_COOLDOWN_MS - elapsed);
}

export function canPrestige(input: {
  state: RebirthGameState;
  talents?: TalentLevels;
  now?: number;
  minAssets?: number;
}): { ok: boolean; reason?: string; points: number } {
  const now = input.now ?? Date.now();
  const assets = totalAssets(input.state);
  const minAssets = sanitizeNumber(input.minAssets, PRESTIGE_ASSET_DIVISOR);
  const points = computePrestigePoints(assets, input.talents);
  if (assets < minAssets) {
    return {
      ok: false,
      reason: "資產尚未達到轉生門檻",
      points,
    };
  }
  const remaining = prestigeCooldownRemainingMs(input.state.lastPrestigeAt, now);
  if (remaining > 0) {
    return {
      ok: false,
      reason: `轉生冷卻中（尚餘 ${Math.ceil(remaining / 1000)} 秒）`,
      points,
    };
  }
  if (points <= 0) {
    return { ok: false, reason: "可獲得轉生點數為 0", points: 0 };
  }
  return { ok: true, points };
}

/**
 * 執行轉生：重置各系等級／資產，保留天賦與突破材料／通行證加速，累加 PP。
 */
export function applyPrestige(input: {
  state: RebirthGameState;
  talents: TalentLevels;
  prestigePoints: number;
  prestigeCount: number;
  spendTalentOn?: TrackId;
  now?: Date;
}): {
  state: RebirthGameState;
  talents: TalentLevels;
  prestigePoints: number;
  prestigeCount: number;
  gainedPoints: number;
} {
  const now = input.now ?? new Date();
  const talents = normalizeTalentLevels(input.talents);
  const check = canPrestige({
    state: input.state,
    talents,
    now: now.getTime(),
  });
  if (!check.ok) {
    throw new Error(check.reason || "無法轉生");
  }

  if (input.spendTalentOn) {
    talents[input.spendTalentOn] += 1;
  }

  const gained = computePrestigePoints(totalAssets(input.state), talents);
  const fresh = createDefaultGameState(now);
  fresh.breakthroughMaterials = input.state.breakthroughMaterials;
  fresh.seasonPassBoosts = input.state.seasonPassBoosts;
  fresh.dailyFreeBoostsUsed = input.state.dailyFreeBoostsUsed;
  fresh.dailyFreeBoostsResetDate = input.state.dailyFreeBoostsResetDate;
  fresh.dailyPackPurchases = input.state.dailyPackPurchases;
  fresh.dailyPackResetDate = input.state.dailyPackResetDate;
  fresh.lastPrestigeAt = now.toISOString();
  // 抽卡圖鑑／保底計數轉生保留
  fresh.gacha = normalizeGachaState(
    input.state.gacha ?? createDefaultGachaState()
  );
  if (input.state.authority?.termsAckedAt) {
    fresh.authority = {
      ...(fresh.authority || {}),
      termsAckedAt: input.state.authority.termsAckedAt,
    };
  }

  return {
    state: fresh,
    talents,
    prestigePoints: clampNonNegative(input.prestigePoints) + gained,
    prestigeCount: Math.max(0, Math.floor(input.prestigeCount)) + 1,
    gainedPoints: gained,
  };
}
