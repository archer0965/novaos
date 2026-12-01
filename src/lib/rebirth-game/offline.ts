import {
  DAILY_FREE_BOOST_LIMIT,
  FREE_BOOST_SECONDS,
  OFFLINE_DOUBLE_CLAIM_MULTIPLIER,
  OFFLINE_FULL_HOURS,
  OFFLINE_MAX_WALL_HOURS,
  OFFLINE_REDUCED_RATE,
  TRACK_IDS,
  type TrackId,
} from "@/lib/rebirth-game/constants";
import { clampNonNegative, sanitizeNumber } from "@/lib/rebirth-game/bignum";
import { totalProductionPerSecond } from "@/lib/rebirth-game/economy";
import {
  addTrackAssets,
  levelsMap,
  remainingFreeBoosts,
  taipeiDateString,
  type RebirthGameState,
  type TalentLevels,
} from "@/lib/rebirth-game/game-state";

export type OfflineSettlement = {
  elapsedSeconds: number;
  effectiveSeconds: number;
  ratePerSecond: number;
  gainedTotal: number;
  perTrack: Record<TrackId, number>;
  usedReducedRate: boolean;
  doubleClaim: boolean;
  state: RebirthGameState;
};

/**
 * 離線收益結算：
 * - 基礎 8 小時完整收益
 * - 超過部分收益率降至 10%
 * - 免廣告月卡或消耗每日免費加速可領雙倍
 */
export function computeOfflineEarnings(input: {
  state: RebirthGameState;
  talents: TalentLevels;
  prestigePoints: number;
  seasonPassActive?: boolean;
  adFreeActive?: boolean;
  /** 是否使用雙倍領取（月卡免費或消耗 1 次每日免費加速） */
  claimDouble?: boolean;
  now?: Date;
  /**
   * 伺服器權威結算：以伺服器時鐘為準，並夾住最大牆上時間。
   * 勿信任客戶端傳來的「現在時間」或倒退的 lastSettledAt。
   */
  enforceServerCaps?: boolean;
}): OfflineSettlement {
  const now = input.now ?? new Date();
  const last = Date.parse(input.state.lastSettledAt);
  let lastMs = Number.isFinite(last) ? last : now.getTime();
  // 未來時間戳視為作弊／時鐘漂移 → 以 now 起算（0 收益）
  if (lastMs > now.getTime()) lastMs = now.getTime();

  let elapsedSeconds = Math.max(
    0,
    Math.floor((now.getTime() - lastMs) / 1000)
  );
  if (input.enforceServerCaps) {
    const maxWall = OFFLINE_MAX_WALL_HOURS * 3600;
    elapsedSeconds = Math.min(elapsedSeconds, maxWall);
  }

  const fullSeconds = OFFLINE_FULL_HOURS * 3600;
  const fullPart = Math.min(elapsedSeconds, fullSeconds);
  const overflow = Math.max(0, elapsedSeconds - fullSeconds);
  const effectiveSeconds =
    fullPart + overflow * OFFLINE_REDUCED_RATE;

  const ratePerSecond = totalProductionPerSecond({
    levels: levelsMap(input.state),
    talents: input.talents,
    prestigePoints: input.prestigePoints,
    seasonPassActive: input.seasonPassActive,
  });

  let doubleClaim = false;
  let state = { ...input.state };
  const day = taipeiDateString(now);
  if (state.dailyFreeBoostsResetDate !== day) {
    state.dailyFreeBoostsUsed = 0;
    state.dailyFreeBoostsResetDate = day;
  }

  if (input.claimDouble) {
    if (input.adFreeActive) {
      doubleClaim = true;
    } else if (remainingFreeBoosts(state) > 0) {
      state.dailyFreeBoostsUsed += 1;
      doubleClaim = true;
    }
  }

  const multiplier = doubleClaim ? OFFLINE_DOUBLE_CLAIM_MULTIPLIER : 1;
  const gainedTotal =
    ratePerSecond * effectiveSeconds * multiplier;

  // 三系均分離線收益（簡化；後續可依權重）
  const share = gainedTotal / TRACK_IDS.length;
  const perTrack = {
    wealth: share,
    ghost: share,
    beast: share,
  } as Record<TrackId, number>;

  for (const track of TRACK_IDS) {
    state = addTrackAssets(state, track, perTrack[track]);
  }
  state.lastSettledAt = now.toISOString();

  return {
    elapsedSeconds,
    effectiveSeconds,
    ratePerSecond,
    gainedTotal: clampNonNegative(gainedTotal),
    perTrack,
    usedReducedRate: overflow > 0,
    doubleClaim,
    state,
  };
}

/** 每日免費加速：折合 FREE_BOOST_SECONDS 秒即時收益（替代看廣告） */
export function applyFreeBoost(input: {
  state: RebirthGameState;
  talents: TalentLevels;
  prestigePoints: number;
  seasonPassActive?: boolean;
  /** 優先消耗通行證加速資源 */
  preferSeasonPassBoost?: boolean;
  now?: Date;
}): {
  ok: boolean;
  reason?: string;
  gainedTotal: number;
  state: RebirthGameState;
  source: "daily_free" | "season_pass" | null;
} {
  const now = input.now ?? new Date();
  let state = { ...input.state };
  const day = taipeiDateString(now);
  if (state.dailyFreeBoostsResetDate !== day) {
    state.dailyFreeBoostsUsed = 0;
    state.dailyFreeBoostsResetDate = day;
  }

  let source: "daily_free" | "season_pass" | null = null;
  if (input.preferSeasonPassBoost && state.seasonPassBoosts > 0) {
    state.seasonPassBoosts -= 1;
    source = "season_pass";
  } else if (remainingFreeBoosts(state) > 0) {
    state.dailyFreeBoostsUsed += 1;
    source = "daily_free";
  } else if (state.seasonPassBoosts > 0) {
    state.seasonPassBoosts -= 1;
    source = "season_pass";
  } else {
    return {
      ok: false,
      reason: `今日免費加速已用盡（上限 ${DAILY_FREE_BOOST_LIMIT} 次）`,
      gainedTotal: 0,
      state,
      source: null,
    };
  }

  const rate = totalProductionPerSecond({
    levels: levelsMap(state),
    talents: input.talents,
    prestigePoints: input.prestigePoints,
    seasonPassActive: input.seasonPassActive,
  });
  const gainedTotal = rate * FREE_BOOST_SECONDS;
  const share = gainedTotal / TRACK_IDS.length;
  for (const track of TRACK_IDS) {
    state = addTrackAssets(state, track, share);
  }
  state.lastSettledAt = now.toISOString();

  return {
    ok: true,
    gainedTotal: clampNonNegative(gainedTotal),
    state,
    source,
  };
}

export function isAdFreeActive(
  expiresAt: string | null | undefined,
  now = Date.now()
): boolean {
  if (!expiresAt) return false;
  const t = Date.parse(expiresAt);
  if (!Number.isFinite(t)) return false;
  return t > now;
}

/** 月卡剩餘整天數（無條件進位顯示至少 1 若仍有效） */
export function adFreeDaysRemaining(
  expiresAt: string | null | undefined,
  now = Date.now()
): number {
  if (!isAdFreeActive(expiresAt, now)) return 0;
  const t = Date.parse(String(expiresAt));
  const ms = Math.max(0, t - now);
  return Math.max(1, Math.ceil(ms / (24 * 60 * 60 * 1000)));
}

export function extendAdFreeExpiry(
  currentExpiresAt: string | null | undefined,
  days: number,
  now = new Date()
): string {
  const addMs = Math.max(0, sanitizeNumber(days, 0)) * 24 * 60 * 60 * 1000;
  const current = currentExpiresAt ? Date.parse(currentExpiresAt) : NaN;
  const baseMs =
    Number.isFinite(current) && current > now.getTime()
      ? current
      : now.getTime();
  return new Date(baseMs + addMs).toISOString();
}
