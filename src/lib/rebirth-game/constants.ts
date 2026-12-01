/** 重生短劇放置遊戲 — 商品、境界與數值常數 */

import { PRODUCTION_URL } from "@/lib/site";

/**
 * 永久公開路徑／網址 — 上線後不得變更。
 * 任何更新、重構、重新部署都必須維持此路徑，僅允許同路徑內容演進。
 * App Router 目錄 `src/app/rebirth-game` 與下方字串必須一致。
 */
export const REBIRTH_GAME_PERMANENT_PATH = "/rebirth-game" as const;
export const REBIRTH_GAME_PERMANENT_URL =
  `${PRODUCTION_URL}${REBIRTH_GAME_PERMANENT_PATH}` as const;
export const REBIRTH_GAME_API_PREFIX = "/api/rebirth-game" as const;

export function rebirthGameLoginPath(): string {
  return `/login?next=${encodeURIComponent(REBIRTH_GAME_PERMANENT_PATH)}`;
}

export const REBIRTH_GAME_MODULE = "rebirth_game" as const;

export type RebirthGameSku =
  | "ad_free_monthly"
  | "season_pass"
  | "daily_pack";

export const REBIRTH_GAME_SKUS: readonly RebirthGameSku[] = [
  "ad_free_monthly",
  "season_pass",
  "daily_pack",
] as const;

export function isRebirthGameSku(
  value: string | null | undefined
): value is RebirthGameSku {
  return (
    value === "ad_free_monthly" ||
    value === "season_pass" ||
    value === "daily_pack"
  );
}

export const REBIRTH_GAME_PRODUCTS = {
  ad_free_monthly: {
    sku: "ad_free_monthly" as const,
    name: "免廣告月卡",
    amount: 50,
    days: 30,
    blurb: "離線收益可領雙倍；免看廣告加速",
  },
  season_pass: {
    sku: "season_pass" as const,
    name: "賽季通行證",
    amount: 150,
    blurb: "啟用通行證並發放加速資源",
  },
  daily_pack: {
    sku: "daily_pack" as const,
    name: "每日限購包",
    minAmount: 30,
    maxAmount: 60,
    defaultAmount: 50,
    dailyLimit: 1,
    blurb: "每日限購 1 次：1 天份掛機收益 + 突破材料",
  },
} as const;

export type TrackId = "wealth" | "ghost" | "beast";

export const TRACK_IDS: readonly TrackId[] = [
  "wealth",
  "ghost",
  "beast",
] as const;

export const TRACK_LABELS: Record<TrackId, string> = {
  wealth: "神豪",
  ghost: "御鬼",
  beast: "御獸",
};

export const REALM_STAGES = [
  { stage: 1, title: "凡人社畜" },
  { stage: 2, title: "都市霸主" },
  { stage: 3, title: "萬界尊者" },
  { stage: 4, title: "諸天主宰" },
  { stage: 5, title: "無上神明" },
] as const;

export type RealmStage = (typeof REALM_STAGES)[number]["stage"];

export function realmTitle(stage: number): string {
  const found = REALM_STAGES.find((r) => r.stage === stage);
  return found?.title ?? REALM_STAGES[0].title;
}

/** 產出：B * (1.15 ^ level) * prestige * buff */
export const PRODUCTION_GROWTH = 1.15;
/** 升級成本：baseCost * (1.18 ^ level) */
export const UPGRADE_COST_GROWTH = 1.18;

export const BASE_PRODUCTION: Record<TrackId, number> = {
  wealth: 10,
  ghost: 8,
  beast: 9,
};

export const BASE_UPGRADE_COST: Record<TrackId, number> = {
  wealth: 50,
  ghost: 45,
  beast: 48,
};

/** 離線收益：前 8 小時完整，之後收益率降至 10% */
export const OFFLINE_FULL_HOURS = 8;
export const OFFLINE_REDUCED_RATE = 0.1;
export const OFFLINE_DOUBLE_CLAIM_MULTIPLIER = 2;
/** 伺服器端離線結算牆上時鐘上限（避免竄改時間戳無限刷） */
export const OFFLINE_MAX_WALL_HOURS = 72;

/** 主觸發（爆擊收割）伺服器節流 */
export const TRIGGER_MIN_INTERVAL_MS = 450;
export const TRIGGER_BURST_SECONDS = 12;
export const TRIGGER_MAX_PER_MINUTE = 40;

/** 全動作 API 節流（防腳本／連點器） */
export const ACTION_MIN_INTERVAL_MS = 120;
export const ACTION_MAX_PER_SECOND = 6;
export const ACTION_MAX_PER_MINUTE = 90;
export const MERGE_MAX_PER_MINUTE = 5;
export const CHECKOUT_MAX_PER_MINUTE = 8;
export const LEADERBOARD_MAX_PER_MINUTE = 30;
export const PROFILE_WRITE_MAX_PER_MINUTE = 20;

/**
 * 物理極限安全係數：允許的「理論最大產出」倍數。
 * 超過 → 視為速度掛／時間旅行／灌值，拒絕寫入並記 anomaly。
 */
export const PHYSICS_SAFETY_MULTIPLIER = 3;
/** 離線雙倍＋溢位緩衝（相對純產速 × 秒數） */
export const PHYSICS_OFFLINE_GAIN_MULT = 2.2;

/** 合併／匯入本地存檔時的硬上限（防竄改灌榜） */
export const MERGE_MAX_TRACK_LEVEL = 2_000;
export const MERGE_MAX_PRESTIGE_COUNT = 5_000;
export const MERGE_MAX_TALENT_LEVEL = 200;
export const MERGE_MAX_BREAKTHROUGH_MATERIALS = 500;

/** 每日免費加速（替代看廣告） */
export const DAILY_FREE_BOOST_LIMIT = 3;
export const FREE_BOOST_SECONDS = 60 * 5; // 每次加速折合 5 分鐘掛機

/** 轉生：最少冷卻、PP 公式底數 */
export const PRESTIGE_COOLDOWN_MS = 60 * 60 * 1000; // 1 小時
export const PRESTIGE_ASSET_DIVISOR = 1e10;
export const PRESTIGE_EXPONENT = 0.2;

/** 賽季通行證發放的加速資源（次數） */
export const SEASON_PASS_BOOST_GRANT = 10;
export const SEASON_PASS_BUFF_MULTIPLIER = 1.25;

/** 每日限購包：發放突破材料數量 */
export const DAILY_PACK_BREAKTHROUGH_MATERIALS = 5;

/**
 * 境界突破條件：
 * - minPrestige：累計轉生次數門檻
 * - minTotalScore：總戰力門檻
 * - materialsRequired：每日限量突破材料消耗
 */
export const REALM_BREAKTHROUGH = {
  2: {
    minPrestige: 1,
    minTotalScore: 1e6,
    materialsRequired: 3,
  },
  3: {
    minPrestige: 5,
    minTotalScore: 1e9,
    materialsRequired: 8,
  },
  4: {
    minPrestige: 15,
    minTotalScore: 1e12,
    materialsRequired: 15,
  },
  5: {
    minPrestige: 40,
    minTotalScore: 1e15,
    materialsRequired: 30,
  },
} as const;

export const DEFAULT_TALENT_LEVELS = {
  wealth: 0,
  ghost: 0,
  beast: 0,
} as const;
