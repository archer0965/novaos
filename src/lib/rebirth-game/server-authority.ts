import { createAdminClient } from "@/lib/supabase/admin";
import {
  ACTION_MAX_PER_MINUTE,
  ACTION_MAX_PER_SECOND,
  ACTION_MIN_INTERVAL_MS,
  MERGE_MAX_BREAKTHROUGH_MATERIALS,
  MERGE_MAX_PRESTIGE_COUNT,
  MERGE_MAX_TALENT_LEVEL,
  MERGE_MAX_TRACK_LEVEL,
  REBIRTH_GAME_PRODUCTS,
  TRACK_IDS,
  TRIGGER_BURST_SECONDS,
  TRIGGER_MAX_PER_MINUTE,
  TRIGGER_MIN_INTERVAL_MS,
  realmTitle,
  type TrackId,
} from "@/lib/rebirth-game/constants";
import { clampNonNegative, sanitizeNumber } from "@/lib/rebirth-game/bignum";
import {
  applyBreakthrough,
  canBreakthrough,
} from "@/lib/rebirth-game/realms";
import {
  applyPrestige,
  canPrestige,
} from "@/lib/rebirth-game/prestige";
import {
  applyFreeBoost,
  computeOfflineEarnings,
  isAdFreeActive,
} from "@/lib/rebirth-game/offline";
import {
  canSpendPpOnTalent,
  spendPpOnTalent,
} from "@/lib/rebirth-game/talents";
import { upgradeCost, totalProductionPerSecond } from "@/lib/rebirth-game/economy";
import {
  isZeroAssetShellState,
  levelsMap,
  normalizeGameState,
  normalizeTalentLevels,
  taipeiDateString,
  totalAssets,
  withStarterAssets,
  type RebirthGameState,
  type TalentLevels,
} from "@/lib/rebirth-game/game-state";
import {
  ensureGameProfile,
  mapGameProfileRow,
  type GameProfileRow,
} from "@/lib/rebirth-game/profile";
import {
  assertAssetsWithinPhysics,
  logSecurityAnomaly,
} from "@/lib/rebirth-game/security";
import {
  GACHA_SINGLE_COST,
  GACHA_TEN_COST,
  collectionPowerBreakdown,
  createDefaultGachaState,
  normalizeGachaState,
  performSummon,
  type GachaPoolId,
} from "@/lib/rebirth-game/gacha";

export type GameActionType =
  | "settle_offline"
  | "free_boost"
  | "upgrade"
  | "prestige"
  | "breakthrough"
  | "talent"
  | "trigger"
  | "summon"
  | "ack_terms"
  | "check_daily_pack";

export class GameActionError extends Error {
  code: string;
  status: number;
  constructor(message: string, code: string, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

type AuthorityMeta = {
  lastActionAt?: string;
  lastTriggerAt?: string;
  triggerWindowStartedAt?: string;
  triggerCountInWindow?: number;
  actionWindowStartedAt?: string;
  actionCountInWindow?: number;
  actionSecondStartedAt?: string;
  actionCountInSecond?: number;
  guestMergedAt?: string | null;
  termsAckedAt?: string | null;
};

function enforceActionThrottle(
  meta: AuthorityMeta,
  now: Date
): void {
  const nowMs = now.getTime();
  const lastAction = meta.lastActionAt ? Date.parse(meta.lastActionAt) : 0;
  if (
    Number.isFinite(lastAction) &&
    lastAction > 0 &&
    nowMs - lastAction < ACTION_MIN_INTERVAL_MS
  ) {
    throw new GameActionError("操作過快", "RATE_LIMIT", 429);
  }

  let secondStart = meta.actionSecondStartedAt
    ? Date.parse(meta.actionSecondStartedAt)
    : NaN;
  let secondCount = Math.max(0, Math.floor(meta.actionCountInSecond || 0));
  if (!Number.isFinite(secondStart) || nowMs - secondStart >= 1000) {
    secondStart = nowMs;
    secondCount = 0;
  }
  if (secondCount >= ACTION_MAX_PER_SECOND) {
    throw new GameActionError("每秒操作次數已達上限", "RATE_LIMIT", 429);
  }

  let windowStart = meta.actionWindowStartedAt
    ? Date.parse(meta.actionWindowStartedAt)
    : NaN;
  let windowCount = Math.max(0, Math.floor(meta.actionCountInWindow || 0));
  if (!Number.isFinite(windowStart) || nowMs - windowStart > 60_000) {
    windowStart = nowMs;
    windowCount = 0;
  }
  if (windowCount >= ACTION_MAX_PER_MINUTE) {
    throw new GameActionError("本分鐘操作次數已達上限", "RATE_LIMIT", 429);
  }

  meta.actionSecondStartedAt = new Date(secondStart).toISOString();
  meta.actionCountInSecond = secondCount + 1;
  meta.actionWindowStartedAt = new Date(windowStart).toISOString();
  meta.actionCountInWindow = windowCount + 1;
}

async function rejectPhysicsOrThrow(input: {
  userId: string;
  state: RebirthGameState;
  talents: TalentLevels;
  prestigePoints: number;
  seasonPassActive: boolean;
  now: Date;
  profileCreatedAt?: string | null;
  context: "prestige" | "breakthrough" | "merge";
}) {
  const check = assertAssetsWithinPhysics({
    state: input.state,
    talents: input.talents,
    prestigePoints: input.prestigePoints,
    seasonPassActive: input.seasonPassActive,
    now: input.now,
    profileCreatedAt: input.profileCreatedAt,
    context: input.context,
  });
  if (check.ok) return;
  await logSecurityAnomaly({
    userId: input.userId,
    action: "physics_rejected",
    meta: check.details,
  });
  throw new GameActionError(check.reason, "PHYSICS_REJECTED", 403);
}

function readMeta(state: RebirthGameState): AuthorityMeta {
  const raw = state.authority;
  if (!raw || typeof raw !== "object") return {};
  return {
    lastActionAt: raw.lastActionAt,
    lastTriggerAt: raw.lastTriggerAt,
    triggerWindowStartedAt: raw.triggerWindowStartedAt,
    triggerCountInWindow: raw.triggerCountInWindow,
    guestMergedAt: raw.guestMergedAt,
    termsAckedAt: raw.termsAckedAt,
    actionWindowStartedAt: (raw as AuthorityMeta).actionWindowStartedAt,
    actionCountInWindow: (raw as AuthorityMeta).actionCountInWindow,
    actionSecondStartedAt: (raw as AuthorityMeta).actionSecondStartedAt,
    actionCountInSecond: (raw as AuthorityMeta).actionCountInSecond,
  };
}

function writeMeta(
  state: RebirthGameState,
  meta: AuthorityMeta
): RebirthGameState {
  return {
    ...state,
    authority: meta,
  } as RebirthGameState;
}

function scoresFromState(state: RebirthGameState) {
  const gacha = normalizeGachaState(state.gacha ?? createDefaultGachaState());
  const power = collectionPowerBreakdown(gacha);
  const wealth = clampNonNegative(state.wealthAssets);
  const ghost = clampNonNegative(state.ghostAssets) + power.ghost;
  const beast = clampNonNegative(state.beastAssets) + power.beast;
  return {
    wealth_score: wealth,
    ghost_score: ghost,
    beast_score: beast,
    total_score: wealth + ghost + beast,
  };
}

export function refreshDailyCounters(
  state: RebirthGameState,
  now = new Date()
): RebirthGameState {
  const day = taipeiDateString(now);
  const next = { ...state };
  if (next.dailyFreeBoostsResetDate !== day) {
    next.dailyFreeBoostsUsed = 0;
    next.dailyFreeBoostsResetDate = day;
  }
  if (next.dailyPackResetDate !== day) {
    next.dailyPackPurchases = 0;
    next.dailyPackResetDate = day;
  }
  return next;
}

export function checkDailyPackEligibility(
  profile: GameProfileRow,
  now = new Date()
): { ok: boolean; reason?: string; purchases: number; limit: number } {
  const state = refreshDailyCounters(
    normalizeGameState(profile.game_state, now),
    now
  );
  const limit = REBIRTH_GAME_PRODUCTS.daily_pack.dailyLimit;
  if (state.dailyPackPurchases >= limit) {
    return {
      ok: false,
      reason: "今日每日限購包已達上限",
      purchases: state.dailyPackPurchases,
      limit,
    };
  }
  return { ok: true, purchases: state.dailyPackPurchases, limit };
}

export async function persistAuthoritativeProfile(input: {
  userId: string;
  profile: {
    display_name: string;
    title: string;
    realm_stage: number;
    prestige_count: number;
    prestige_points: number;
    talent_levels: TalentLevels;
    game_state: RebirthGameState;
    ad_free_expires_at: string | null;
    season_pass_active: boolean;
  };
  expectedUpdatedAt?: string | null;
  action: GameActionType;
  meta?: Record<string, unknown>;
}): Promise<GameProfileRow> {
  const admin = createAdminClient();
  const scores = scoresFromState(input.profile.game_state);
  const payload = {
    display_name: input.profile.display_name,
    title: input.profile.title,
    realm_stage: input.profile.realm_stage,
    prestige_count: input.profile.prestige_count,
    prestige_points: input.profile.prestige_points,
    talent_levels: input.profile.talent_levels,
    game_state: input.profile.game_state,
    ad_free_expires_at: input.profile.ad_free_expires_at,
    season_pass_active: input.profile.season_pass_active,
    ...scores,
  };

  let query = admin
    .from("game_profiles")
    .update(payload)
    .eq("user_id", input.userId);

  if (input.expectedUpdatedAt) {
    query = query.eq("updated_at", input.expectedUpdatedAt);
  }

  const { data, error } = await query.select("*").maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) {
    throw new GameActionError(
      "存檔已被其他操作更新，請重新整理後再試",
      "CONFLICT",
      409
    );
  }

  // Best-effort audit log（表可能尚未 migrate）
  const { error: logError } = await admin.from("game_action_log").insert({
    user_id: input.userId,
    action: input.action,
    meta: input.meta || {},
  });
  if (logError && logError.code !== "42P01") {
    console.warn("[rebirth-game] action log", logError.message);
  }

  return mapGameProfileRow(data as Record<string, unknown>);
}

function profileBundle(profile: GameProfileRow) {
  return {
    display_name: profile.display_name,
    title: profile.title,
    realm_stage: profile.realm_stage,
    prestige_count: profile.prestige_count,
    prestige_points: profile.prestige_points,
    talent_levels: profile.talent_levels,
    game_state: profile.game_state,
    ad_free_expires_at: profile.ad_free_expires_at,
    season_pass_active: profile.season_pass_active,
  };
}

export async function applyServerGameAction(input: {
  userId: string;
  action: GameActionType;
  track?: TrackId;
  claimDouble?: boolean;
  /** summon：ghost | beast */
  pool?: GachaPoolId;
  /** summon：1 | 10 */
  count?: 1 | 10;
  displayName?: string | null;
}): Promise<{ profile: GameProfileRow; result: Record<string, unknown> }> {
  const now = new Date();
  const existing = await ensureGameProfile({
    userId: input.userId,
    displayName: input.displayName,
  });

  let state = refreshDailyCounters(
    normalizeGameState(existing.game_state, now),
    now
  );
  // 動作路徑再保一次：舊雲端全 0 空殼當場補新手包，避免升級／打臉卡死
  if (
    existing.prestige_count === 0 &&
    existing.prestige_points === 0 &&
    isZeroAssetShellState(state)
  ) {
    state = withStarterAssets(state);
  }
  let talents = normalizeTalentLevels(existing.talent_levels);
  let prestigePoints = existing.prestige_points;
  let prestigeCount = existing.prestige_count;
  let realmStage = existing.realm_stage;
  let title = existing.title;
  const meta = readMeta(state);
  const result: Record<string, unknown> = {};

  // 讀取／確認／離線結算：不套用「最短間隔」節流（合併後自動結算常撞上）
  // 仍保留每秒／每分鐘上限於其他寫入動作
  if (
    input.action !== "check_daily_pack" &&
    input.action !== "ack_terms" &&
    input.action !== "settle_offline"
  ) {
    enforceActionThrottle(meta, now);
  } else if (input.action === "settle_offline") {
    // settle 只記 lastActionAt，不擋自動結算
    meta.lastActionAt = now.toISOString();
  }

  switch (input.action) {
    case "ack_terms": {
      meta.termsAckedAt = now.toISOString();
      state = writeMeta(state, meta);
      const savedAck = await persistAuthoritativeProfile({
        userId: input.userId,
        profile: {
          ...profileBundle(existing),
          game_state: state,
        },
        expectedUpdatedAt: existing.updated_at,
        action: "ack_terms",
        meta: { termsAckedAt: meta.termsAckedAt },
      });
      return {
        profile: savedAck,
        result: { termsAckedAt: meta.termsAckedAt },
      };
    }
    case "check_daily_pack": {
      const check = checkDailyPackEligibility(
        { ...existing, game_state: state },
        now
      );
      return {
        profile: existing,
        result: check,
      };
    }
    case "settle_offline": {
      // 僅使用伺服器 now；拒絕客戶端時間／未來 lastSettledAt（offline 內處理）
      const settled = computeOfflineEarnings({
        state,
        talents,
        prestigePoints,
        seasonPassActive: existing.season_pass_active,
        adFreeActive: isAdFreeActive(existing.ad_free_expires_at, now.getTime()),
        claimDouble: Boolean(input.claimDouble),
        now,
        enforceServerCaps: true,
      });
      state = settled.state;
      result.gainedTotal = settled.gainedTotal;
      result.doubleClaim = settled.doubleClaim;
      result.elapsedSeconds = settled.elapsedSeconds;
      result.usedReducedRate = settled.usedReducedRate;
      result.serverNow = now.toISOString();
      break;
    }
    case "free_boost": {
      const boosted = applyFreeBoost({
        state,
        talents,
        prestigePoints,
        seasonPassActive: existing.season_pass_active,
        preferSeasonPassBoost: true,
        now,
      });
      if (!boosted.ok) {
        throw new GameActionError(
          boosted.reason || "無法加速",
          "BOOST_DENIED",
          429
        );
      }
      state = boosted.state;
      result.gainedTotal = boosted.gainedTotal;
      result.source = boosted.source;
      break;
    }
    case "upgrade": {
      const track = input.track;
      if (!track || !TRACK_IDS.includes(track)) {
        throw new GameActionError("無效的升級系統", "BAD_TRACK");
      }
      const level = levelsMap(state)[track];
      const cost = upgradeCost({ track, level });
      const assets =
        track === "wealth"
          ? state.wealthAssets
          : track === "ghost"
            ? state.ghostAssets
            : state.beastAssets;
      if (assets + 1e-9 < cost) {
        throw new GameActionError("資產不足，無法升級", "INSUFFICIENT_ASSETS");
      }
      if (track === "wealth") {
        state = {
          ...state,
          wealthAssets: state.wealthAssets - cost,
          wealthLevel: state.wealthLevel + 1,
        };
      } else if (track === "ghost") {
        state = {
          ...state,
          ghostAssets: state.ghostAssets - cost,
          ghostLevel: state.ghostLevel + 1,
        };
      } else {
        state = {
          ...state,
          beastAssets: state.beastAssets - cost,
          beastLevel: state.beastLevel + 1,
        };
      }
      result.track = track;
      result.level = level + 1;
      result.cost = cost;
      break;
    }
    case "prestige": {
      await rejectPhysicsOrThrow({
        userId: input.userId,
        state,
        talents,
        prestigePoints,
        seasonPassActive: existing.season_pass_active,
        now,
        profileCreatedAt: existing.created_at,
        context: "prestige",
      });
      const gate = canPrestige({
        state,
        talents,
        now: now.getTime(),
      });
      if (!gate.ok) {
        throw new GameActionError(gate.reason || "無法轉生", "PRESTIGE_DENIED");
      }
      const applied = applyPrestige({
        state,
        talents,
        prestigePoints,
        prestigeCount,
        now,
      });
      state = applied.state;
      talents = applied.talents;
      prestigePoints = applied.prestigePoints;
      prestigeCount = applied.prestigeCount;
      result.gainedPoints = applied.gainedPoints;
      result.serverNow = now.toISOString();
      break;
    }
    case "breakthrough": {
      await rejectPhysicsOrThrow({
        userId: input.userId,
        state,
        talents,
        prestigePoints,
        seasonPassActive: existing.season_pass_active,
        now,
        profileCreatedAt: existing.created_at,
        context: "breakthrough",
      });
      const gate = canBreakthrough({
        realmStage,
        prestigeCount,
        totalScore: totalAssets(state),
        state,
      });
      if (!gate.ok) {
        throw new GameActionError(
          gate.reason || "無法突破",
          "BREAKTHROUGH_DENIED"
        );
      }
      const applied = applyBreakthrough({
        realmStage,
        prestigeCount,
        totalScore: totalAssets(state),
        state,
      });
      realmStage = applied.realmStage;
      title = applied.title;
      state = applied.state;
      result.realmStage = realmStage;
      result.title = title;
      result.serverNow = now.toISOString();
      break;
    }
    case "talent": {
      const track = input.track;
      if (!track || !TRACK_IDS.includes(track)) {
        throw new GameActionError("無效的天賦方向", "BAD_TRACK");
      }
      const gate = canSpendPpOnTalent({
        talents,
        prestigePoints,
        track,
      });
      if (!gate.ok) {
        throw new GameActionError(gate.reason || "無法升級天賦", "TALENT_DENIED");
      }
      const spent = spendPpOnTalent({ talents, prestigePoints, track });
      talents = spent.talents;
      prestigePoints = spent.prestigePoints;
      result.track = track;
      result.cost = spent.cost;
      result.level = spent.talents[track];
      break;
    }
    case "trigger": {
      const lastTrigger = meta.lastTriggerAt
        ? Date.parse(meta.lastTriggerAt)
        : 0;
      if (
        Number.isFinite(lastTrigger) &&
        now.getTime() - lastTrigger < TRIGGER_MIN_INTERVAL_MS
      ) {
        throw new GameActionError("操作過快", "RATE_LIMIT", 429);
      }
      let windowStart = meta.triggerWindowStartedAt
        ? Date.parse(meta.triggerWindowStartedAt)
        : NaN;
      let count = Math.max(0, Math.floor(meta.triggerCountInWindow || 0));
      if (!Number.isFinite(windowStart) || now.getTime() - windowStart > 60_000) {
        windowStart = now.getTime();
        count = 0;
      }
      if (count >= TRIGGER_MAX_PER_MINUTE) {
        throw new GameActionError("本分鐘觸發次數已達上限", "RATE_LIMIT", 429);
      }
      const burst =
        totalProductionPerSecond({
          levels: levelsMap(state),
          talents,
          prestigePoints,
          seasonPassActive: existing.season_pass_active,
        }) * TRIGGER_BURST_SECONDS;
      const share = burst / TRACK_IDS.length;
      state = {
        ...state,
        wealthAssets: state.wealthAssets + share,
        ghostAssets: state.ghostAssets + share,
        beastAssets: state.beastAssets + share,
      };
      meta.lastTriggerAt = now.toISOString();
      meta.triggerWindowStartedAt = new Date(windowStart).toISOString();
      meta.triggerCountInWindow = count + 1;
      result.gainedTotal = burst;
      break;
    }
    case "summon": {
      const poolId = input.pool;
      if (poolId !== "ghost" && poolId !== "beast") {
        throw new GameActionError("無效的召喚池", "BAD_POOL");
      }
      const count = input.count === 10 ? 10 : 1;
      const cost = count === 10 ? GACHA_TEN_COST : GACHA_SINGLE_COST;
      const assets =
        poolId === "ghost" ? state.ghostAssets : state.beastAssets;
      if (assets + 1e-9 < cost) {
        throw new GameActionError(
          poolId === "ghost"
            ? "御鬼戰力資產不足，無法召喚"
            : "御獸評分資產不足，無法召喚",
          "INSUFFICIENT_ASSETS"
        );
      }
      const gacha = normalizeGachaState(
        state.gacha ?? createDefaultGachaState()
      );
      const summoned = performSummon({
        poolId,
        count,
        gacha,
      });
      if (poolId === "ghost") {
        state = { ...state, ghostAssets: state.ghostAssets - cost };
      } else {
        state = { ...state, beastAssets: state.beastAssets - cost };
      }
      state = {
        ...state,
        gacha: {
          ...gacha,
          [poolId]: summoned.pool,
        },
      };
      result.pool = poolId;
      result.count = count;
      result.cost = cost;
      result.pity_ssr_count = summoned.pity_ssr_count;
      result.pity_ur_count = summoned.pity_ur_count;
      result.untilSsr = summoned.untilSsr;
      result.untilUr = summoned.untilUr;
      result.pulls = summoned.pulls.map((p) => ({
        id: p.unit.id,
        name: p.unit.name,
        rarity: p.rarity,
        stars: p.newStars,
        isNew: p.isNew,
        pityForced: p.pityForced,
      }));
      result.collectionPower = collectionPowerBreakdown(state.gacha!);
      break;
    }
    default:
      throw new GameActionError("未知動作", "BAD_ACTION");
  }

  meta.lastActionAt = now.toISOString();
  state = writeMeta(state, meta);

  const nextProfile = {
    ...profileBundle(existing),
    title,
    realm_stage: realmStage,
    prestige_count: prestigeCount,
    prestige_points: prestigePoints,
    talent_levels: talents,
    game_state: state,
  };

  const saved = await persistAuthoritativeProfile({
    userId: input.userId,
    profile: nextProfile,
    expectedUpdatedAt: existing.updated_at,
    action: input.action,
    meta: result,
  });

  return { profile: saved, result };
}

function isFreshCloudProfile(profile: GameProfileRow): boolean {
  const levels = levelsMap(profile.game_state);
  const assets = totalAssets(profile.game_state);
  return (
    profile.prestige_count === 0 &&
    profile.prestige_points === 0 &&
    profile.realm_stage <= 1 &&
    levels.wealth === 0 &&
    levels.ghost === 0 &&
    levels.beast === 0 &&
    assets < 50 &&
    !profile.season_pass_active &&
    !isAdFreeActive(profile.ad_free_expires_at)
  );
}

/** 粗略進度權重：用來決定訪客本地 vs 雲端誰較新，避免登入後洗掉試玩進度 */
export function progressWeight(input: {
  realmStage: number;
  prestigeCount: number;
  prestigePoints: number;
  talents: TalentLevels;
  state: RebirthGameState;
}): number {
  const levels = levelsMap(input.state);
  const levelSum = levels.wealth + levels.ghost + levels.beast;
  const talentSum =
    input.talents.wealth + input.talents.beast + input.talents.ghost;
  const assets = totalAssets(input.state);
  return (
    input.realmStage * 1e15 +
    input.prestigeCount * 1e12 +
    input.prestigePoints * 1e9 +
    levelSum * 1e6 +
    talentSum * 1e3 +
    assets
  );
}

function guestProgressAtLeastCloud(input: {
  local: {
    realmStage?: number;
    prestigeCount?: number;
    prestigePoints?: number;
    talents?: TalentLevels;
    state?: unknown;
  };
  cloud: GameProfileRow;
  now: Date;
}): boolean {
  const localClamped = clampImportedLocal({
    ...input.local,
    now: input.now,
  });
  const guestW = progressWeight({
    realmStage: localClamped.realm_stage,
    prestigeCount: localClamped.prestige_count,
    prestigePoints: localClamped.prestige_points,
    talents: localClamped.talent_levels,
    state: localClamped.game_state,
  });
  const cloudW = progressWeight({
    realmStage: input.cloud.realm_stage,
    prestigeCount: input.cloud.prestige_count,
    prestigePoints: input.cloud.prestige_points,
    talents: input.cloud.talent_levels,
    state: input.cloud.game_state,
  });
  return guestW >= cloudW;
}

function clampImportedLocal(input: {
  displayName?: string;
  realmStage?: number;
  title?: string;
  prestigeCount?: number;
  prestigePoints?: number;
  talents?: TalentLevels;
  state?: unknown;
  now: Date;
}): {
  display_name: string;
  title: string;
  realm_stage: number;
  prestige_count: number;
  prestige_points: number;
  talent_levels: TalentLevels;
  game_state: RebirthGameState;
} {
  const talents = normalizeTalentLevels(input.talents);
  for (const track of TRACK_IDS) {
    talents[track] = Math.min(
      MERGE_MAX_TALENT_LEVEL,
      Math.max(0, Math.floor(talents[track]))
    );
  }

  const state = normalizeGameState(input.state, input.now);
  state.wealthLevel = Math.min(
    MERGE_MAX_TRACK_LEVEL,
    Math.max(0, Math.floor(state.wealthLevel))
  );
  state.ghostLevel = Math.min(
    MERGE_MAX_TRACK_LEVEL,
    Math.max(0, Math.floor(state.ghostLevel))
  );
  state.beastLevel = Math.min(
    MERGE_MAX_TRACK_LEVEL,
    Math.max(0, Math.floor(state.beastLevel))
  );
  state.breakthroughMaterials = Math.min(
    MERGE_MAX_BREAKTHROUGH_MATERIALS,
    Math.max(0, Math.floor(state.breakthroughMaterials))
  );
  // 資產以「當前等級 × 合理離線產出」粗估上限，避免灌入天文數字上榜
  const rate = totalProductionPerSecond({
    levels: levelsMap(state),
    talents,
    prestigePoints: Math.min(
      MERGE_MAX_PRESTIGE_COUNT * 50,
      sanitizeNumber(input.prestigePoints, 0)
    ),
    seasonPassActive: false,
  });
  const assetCap = Math.max(1_000, rate * 72 * 3600 * 2);
  state.wealthAssets = Math.min(assetCap, clampNonNegative(state.wealthAssets));
  state.ghostAssets = Math.min(assetCap, clampNonNegative(state.ghostAssets));
  state.beastAssets = Math.min(assetCap, clampNonNegative(state.beastAssets));
  // 伺服器時鐘接管結算錨點
  state.lastSettledAt = input.now.toISOString();
  state.dailyFreeBoostsUsed = 0;
  state.dailyFreeBoostsResetDate = taipeiDateString(input.now);
  state.dailyPackPurchases = 0;
  state.dailyPackResetDate = taipeiDateString(input.now);
  state.lastPrestigeAt = null;
  state.seasonPassBoosts = 0; // 付費資源只認雲端
  // 圖鑑／保底可從訪客匯入（已 normalize）
  state.gacha = normalizeGachaState(state.gacha ?? createDefaultGachaState());

  const realmStage = Math.min(
    5,
    Math.max(1, Math.floor(sanitizeNumber(input.realmStage, 1)))
  );
  const prestigeCount = Math.min(
    MERGE_MAX_PRESTIGE_COUNT,
    Math.max(0, Math.floor(sanitizeNumber(input.prestigeCount, 0)))
  );
  const prestigePoints = Math.min(
    MERGE_MAX_PRESTIGE_COUNT * 50,
    Math.max(0, sanitizeNumber(input.prestigePoints, 0))
  );

  return {
    display_name: (input.displayName || "旅人").trim().slice(0, 40) || "旅人",
    title: realmTitle(realmStage),
    realm_stage: realmStage,
    prestige_count: prestigeCount,
    prestige_points: prestigePoints,
    talent_levels: talents,
    game_state: writeMeta(state, {
      guestMergedAt: input.now.toISOString(),
      lastActionAt: input.now.toISOString(),
    }),
  };
}

/**
 * 訪客本地進度 → 雲端合併。
 * - 尚未合併過，且（雲端全新 或 訪客進度 ≥ 雲端）：匯入訪客（硬上限夾住）
 * - 已合併過，或雲端明顯較新：伺服器為準（不覆蓋）
 * 付費權益（月卡／通行證）永遠保留雲端欄位。
 */
export async function mergeGuestSaveToServer(input: {
  userId: string;
  displayName?: string | null;
  local: {
    displayName?: string;
    realmStage?: number;
    title?: string;
    prestigeCount?: number;
    prestigePoints?: number;
    talents?: TalentLevels;
    state?: unknown;
  };
}): Promise<{
  merged: boolean;
  reason: "imported_guest" | "server_authoritative" | "already_merged";
  profile: GameProfileRow;
}> {
  const now = new Date();
  const existing = await ensureGameProfile({
    userId: input.userId,
    displayName: input.displayName,
  });
  const meta = readMeta(existing.game_state);
  if (meta.guestMergedAt) {
    return {
      merged: false,
      reason: "already_merged",
      profile: existing,
    };
  }

  const shouldImport =
    isFreshCloudProfile(existing) ||
    guestProgressAtLeastCloud({
      local: input.local,
      cloud: existing,
      now,
    });

  if (!shouldImport) {
    return {
      merged: false,
      reason: "server_authoritative",
      profile: existing,
    };
  }

  const imported = clampImportedLocal({
    ...input.local,
    displayName: input.local.displayName || input.displayName || existing.display_name,
    now,
  });

  // 訪客匯入僅依賴 clampImportedLocal 硬上限（等級／資產／PP）；
  // 不以「帳號剛建立 elapsed≈0」的物理極限誤殺合法本地試玩。

  const saved = await persistAuthoritativeProfile({
    userId: input.userId,
    profile: {
      ...imported,
      ad_free_expires_at: existing.ad_free_expires_at,
      season_pass_active: existing.season_pass_active,
    },
    expectedUpdatedAt: existing.updated_at,
    action: "settle_offline",
    meta: { merge: "imported_guest" },
  });

  return { merged: true, reason: "imported_guest", profile: saved };
}
