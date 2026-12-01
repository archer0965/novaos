import {
  DAILY_FREE_BOOST_LIMIT,
  DEFAULT_TALENT_LEVELS,
  type TrackId,
} from "@/lib/rebirth-game/constants";
import { clampNonNegative, sanitizeNumber } from "@/lib/rebirth-game/bignum";
import {
  createDefaultGachaState,
  normalizeGachaState,
  type GachaState,
} from "@/lib/rebirth-game/gacha";

export type TalentLevels = {
  wealth: number;
  ghost: number;
  beast: number;
};

export type RebirthGameState = {
  wealthLevel: number;
  ghostLevel: number;
  beastLevel: number;
  wealthAssets: number;
  ghostAssets: number;
  beastAssets: number;
  /** ISO timestamp of last offline settlement */
  lastSettledAt: string;
  /** 每日免費加速已用次數 */
  dailyFreeBoostsUsed: number;
  /** Asia/Taipei 日期 YYYY-MM-DD */
  dailyFreeBoostsResetDate: string;
  /** 每日限購包當日已購次數 */
  dailyPackPurchases: number;
  dailyPackResetDate: string;
  /** 突破材料（每日限購包／活動發放） */
  breakthroughMaterials: number;
  /** 通行證加速資源剩餘次數 */
  seasonPassBoosts: number;
  /** 上次轉生時間 ISO */
  lastPrestigeAt: string | null;
  /**
   * 御鬼／御獸召喚圖鑑與保底計數（轉生保留）
   * pity_ssr_count / pity_ur_count 存在各 pool 內
   */
  gacha?: GachaState;
  /** 伺服器權威中繼資料（節流、合併標記） */
  authority?: {
    lastActionAt?: string;
    lastTriggerAt?: string;
    triggerWindowStartedAt?: string;
    triggerCountInWindow?: number;
    guestMergedAt?: string | null;
    /** 已確認遊戲規則／付費須知 */
    termsAckedAt?: string | null;
  };
};

export function taipeiDateString(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** 新手開局資產（可立刻打臉／升級／體驗十連召喚，避免全 0 空殼） */
export const STARTER_ASSETS = {
  wealth: 500,
  ghost: 8000,
  beast: 8000,
} as const;

export function createDefaultGameState(
  now = new Date()
): RebirthGameState {
  const day = taipeiDateString(now);
  return {
    wealthLevel: 0,
    ghostLevel: 0,
    beastLevel: 0,
    wealthAssets: STARTER_ASSETS.wealth,
    ghostAssets: STARTER_ASSETS.ghost,
    beastAssets: STARTER_ASSETS.beast,
    lastSettledAt: now.toISOString(),
    dailyFreeBoostsUsed: 0,
    dailyFreeBoostsResetDate: day,
    dailyPackPurchases: 0,
    dailyPackResetDate: day,
    breakthroughMaterials: 0,
    seasonPassBoosts: 0,
    lastPrestigeAt: null,
    gacha: createDefaultGachaState(),
  };
}

/**
 * 三系等級與資產皆為 0 的空殼（不論 authority 旗標）。
 * 用於補發新手包——即使曾誤寫 guestMergedAt 也要救回。
 */
export function isZeroAssetShellState(state: RebirthGameState): boolean {
  return (
    state.wealthLevel === 0 &&
    state.ghostLevel === 0 &&
    state.beastLevel === 0 &&
    state.wealthAssets === 0 &&
    state.ghostAssets === 0 &&
    state.beastAssets === 0
  );
}

/** 雲端空殼存檔（三系等級與資產全 0、未合併）→ 合併邏輯用 */
export function isEmptyFreshGameState(state: RebirthGameState): boolean {
  return (
    isZeroAssetShellState(state) &&
    !state.authority?.guestMergedAt &&
    !state.authority?.lastTriggerAt
  );
}

/** 把空殼狀態補上新手資產（保留 authority／gacha／日期欄位） */
export function withStarterAssets(
  state: RebirthGameState
): RebirthGameState {
  if (!isZeroAssetShellState(state)) return state;
  return {
    ...state,
    wealthAssets: STARTER_ASSETS.wealth,
    ghostAssets: STARTER_ASSETS.ghost,
    beastAssets: STARTER_ASSETS.beast,
  };
}

function asObject(raw: unknown): Record<string, unknown> {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  return {};
}

export function normalizeTalentLevels(raw: unknown): TalentLevels {
  const obj = asObject(raw);
  return {
    wealth: Math.max(
      0,
      Math.floor(sanitizeNumber(obj.wealth, DEFAULT_TALENT_LEVELS.wealth))
    ),
    ghost: Math.max(
      0,
      Math.floor(sanitizeNumber(obj.ghost, DEFAULT_TALENT_LEVELS.ghost))
    ),
    beast: Math.max(
      0,
      Math.floor(sanitizeNumber(obj.beast, DEFAULT_TALENT_LEVELS.beast))
    ),
  };
}

export function normalizeGameState(
  raw: unknown,
  now = new Date()
): RebirthGameState {
  const defaults = createDefaultGameState(now);
  const obj = asObject(raw);
  const day = taipeiDateString(now);

  const freeReset =
    typeof obj.dailyFreeBoostsResetDate === "string"
      ? obj.dailyFreeBoostsResetDate
      : defaults.dailyFreeBoostsResetDate;
  const packReset =
    typeof obj.dailyPackResetDate === "string"
      ? obj.dailyPackResetDate
      : defaults.dailyPackResetDate;

  let dailyFreeBoostsUsed = Math.max(
    0,
    Math.floor(sanitizeNumber(obj.dailyFreeBoostsUsed, 0))
  );
  let dailyPackPurchases = Math.max(
    0,
    Math.floor(sanitizeNumber(obj.dailyPackPurchases, 0))
  );

  const freeResetDate = freeReset === day ? freeReset : day;
  if (freeReset !== day) dailyFreeBoostsUsed = 0;

  const packResetDate = packReset === day ? packReset : day;
  if (packReset !== day) dailyPackPurchases = 0;

  const authorityRaw = asObject(obj.authority);
  const authority =
    Object.keys(authorityRaw).length > 0
      ? {
          lastActionAt:
            typeof authorityRaw.lastActionAt === "string"
              ? authorityRaw.lastActionAt
              : undefined,
          lastTriggerAt:
            typeof authorityRaw.lastTriggerAt === "string"
              ? authorityRaw.lastTriggerAt
              : undefined,
          triggerWindowStartedAt:
            typeof authorityRaw.triggerWindowStartedAt === "string"
              ? authorityRaw.triggerWindowStartedAt
              : undefined,
          triggerCountInWindow: Math.max(
            0,
            Math.floor(sanitizeNumber(authorityRaw.triggerCountInWindow, 0))
          ),
          guestMergedAt:
            typeof authorityRaw.guestMergedAt === "string"
              ? authorityRaw.guestMergedAt
              : null,
          termsAckedAt:
            typeof authorityRaw.termsAckedAt === "string"
              ? authorityRaw.termsAckedAt
              : null,
        }
      : undefined;

  // 缺欄位時用 defaults（含新手包）；明確寫入 0 仍保留 0（之後由 withStarterAssets 救援）
  const hasAssetFields =
    "wealthAssets" in obj || "ghostAssets" in obj || "beastAssets" in obj;

  return {
    wealthLevel: Math.max(0, Math.floor(sanitizeNumber(obj.wealthLevel, 0))),
    ghostLevel: Math.max(0, Math.floor(sanitizeNumber(obj.ghostLevel, 0))),
    beastLevel: Math.max(0, Math.floor(sanitizeNumber(obj.beastLevel, 0))),
    wealthAssets: clampNonNegative(
      obj.wealthAssets,
      hasAssetFields ? 0 : defaults.wealthAssets
    ),
    ghostAssets: clampNonNegative(
      obj.ghostAssets,
      hasAssetFields ? 0 : defaults.ghostAssets
    ),
    beastAssets: clampNonNegative(
      obj.beastAssets,
      hasAssetFields ? 0 : defaults.beastAssets
    ),
    lastSettledAt:
      typeof obj.lastSettledAt === "string" && obj.lastSettledAt
        ? obj.lastSettledAt
        : defaults.lastSettledAt,
    dailyFreeBoostsUsed,
    dailyFreeBoostsResetDate: freeResetDate,
    dailyPackPurchases,
    dailyPackResetDate: packResetDate,
    breakthroughMaterials: Math.max(
      0,
      Math.floor(sanitizeNumber(obj.breakthroughMaterials, 0))
    ),
    seasonPassBoosts: Math.max(
      0,
      Math.floor(sanitizeNumber(obj.seasonPassBoosts, 0))
    ),
    lastPrestigeAt:
      typeof obj.lastPrestigeAt === "string" ? obj.lastPrestigeAt : null,
    gacha: normalizeGachaState(obj.gacha ?? defaults.gacha),
    ...(authority ? { authority } : {}),
  };
}

export function trackLevel(state: RebirthGameState, track: TrackId): number {
  if (track === "wealth") return state.wealthLevel;
  if (track === "ghost") return state.ghostLevel;
  return state.beastLevel;
}

export function trackAssets(state: RebirthGameState, track: TrackId): number {
  if (track === "wealth") return state.wealthAssets;
  if (track === "ghost") return state.ghostAssets;
  return state.beastAssets;
}

export function setTrackLevel(
  state: RebirthGameState,
  track: TrackId,
  level: number
): RebirthGameState {
  const next = { ...state };
  const value = Math.max(0, Math.floor(level));
  if (track === "wealth") next.wealthLevel = value;
  else if (track === "ghost") next.ghostLevel = value;
  else next.beastLevel = value;
  return next;
}

export function addTrackAssets(
  state: RebirthGameState,
  track: TrackId,
  amount: number
): RebirthGameState {
  const add = clampNonNegative(amount, 0);
  const next = { ...state };
  if (track === "wealth") next.wealthAssets = clampNonNegative(next.wealthAssets + add);
  else if (track === "ghost") next.ghostAssets = clampNonNegative(next.ghostAssets + add);
  else next.beastAssets = clampNonNegative(next.beastAssets + add);
  return next;
}

export function totalAssets(state: RebirthGameState): number {
  return (
    clampNonNegative(state.wealthAssets) +
    clampNonNegative(state.ghostAssets) +
    clampNonNegative(state.beastAssets)
  );
}

export function levelsMap(
  state: RebirthGameState
): Record<TrackId, number> {
  return {
    wealth: state.wealthLevel,
    ghost: state.ghostLevel,
    beast: state.beastLevel,
  };
}

export function remainingFreeBoosts(state: RebirthGameState): number {
  return Math.max(0, DAILY_FREE_BOOST_LIMIT - state.dailyFreeBoostsUsed);
}
