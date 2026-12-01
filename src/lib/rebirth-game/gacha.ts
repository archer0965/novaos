/**
 * 御鬼／御獸召喚池 + 保底（Pity）
 * 稀有度：R 70% / SR 22% / SSR 6.5% / UR 1.5%
 * 小保底 30 抽必出 SSR+；大保底 90 抽必出 UR；抽到 UR 重置 UR 計數。
 */

import { clampNonNegative, sanitizeNumber } from "@/lib/rebirth-game/bignum";
import type { RebirthGameState } from "@/lib/rebirth-game/game-state";

export type GachaPoolId = "ghost" | "beast";
export type GachaRarity = "R" | "SR" | "SSR" | "UR";

export type GachaUnitDef = {
  id: string;
  pool: GachaPoolId;
  rarity: GachaRarity;
  name: string;
  blurb: string;
};

export type OwnedUnit = {
  stars: number;
  copies: number;
};

export type PoolPityState = {
  /** 距離上次 SSR+ 的累計抽數（抽到 SSR+ 歸零） */
  pity_ssr_count: number;
  /** 距離上次 UR 的累計抽數（抽到 UR 歸零） */
  pity_ur_count: number;
  owned: Record<string, OwnedUnit>;
};

export type GachaState = {
  ghost: PoolPityState;
  beast: PoolPityState;
};

export const GACHA_RATES: Record<GachaRarity, number> = {
  R: 0.7,
  SR: 0.22,
  SSR: 0.065,
  UR: 0.015,
};

/** 權重基點（總和 10000） */
export const GACHA_WEIGHT_BP: Record<GachaRarity, number> = {
  R: 7000,
  SR: 2200,
  SSR: 650,
  UR: 150,
};

export const GACHA_PITY_SSR = 30;
export const GACHA_PITY_UR = 90;
export const GACHA_MAX_STARS = 5;
export const GACHA_SINGLE_COST = 800;
export const GACHA_TEN_COST = 7200;

/** 圖鑑戰力：納入御鬼／御獸／總榜 */
export const GACHA_POWER_BY_RARITY: Record<GachaRarity, number> = {
  R: 120,
  SR: 480,
  SSR: 2_400,
  UR: 12_000,
};

export const GACHA_UNITS: readonly GachaUnitDef[] = [
  // 御鬼
  { id: "ghost_r_shade", pool: "ghost", rarity: "R", name: "路燈怨靈", blurb: "加班到靈魂出竅" },
  { id: "ghost_r_echo", pool: "ghost", rarity: "R", name: "回音小鬼", blurb: "專職複讀打臉台詞" },
  { id: "ghost_sr_ink", pool: "ghost", rarity: "SR", name: "墨影書僮", blurb: "契約寫進劇本裡" },
  { id: "ghost_sr_veil", pool: "ghost", rarity: "SR", name: "紗簾妖姬", blurb: "鏡頭一切就改結局" },
  { id: "ghost_ssr_judge", pool: "ghost", rarity: "SSR", name: "地府製片人", blurb: "收視率就是功德" },
  { id: "ghost_ssr_blade", pool: "ghost", rarity: "SSR", name: "斬業刀侍", blurb: "一刀剪掉虐點" },
  { id: "ghost_ur_empress", pool: "ghost", rarity: "UR", name: "萬界鬼后", blurb: "重生線的最終 Boss" },
  { id: "ghost_ur_director", pool: "ghost", rarity: "UR", name: "無上執導神", blurb: "改寫你的轉生劇本" },
  // 御獸
  { id: "beast_r_cat", pool: "beast", rarity: "R", name: "便利店橘貓", blurb: "盯著你的便當" },
  { id: "beast_r_pup", pool: "beast", rarity: "R", name: "保全柴犬", blurb: "只對反派狂吠" },
  { id: "beast_sr_fox", pool: "beast", rarity: "SR", name: "都市狐仙", blurb: "專收心機女的學費" },
  { id: "beast_sr_crane", pool: "beast", rarity: "SR", name: "雲端仙鶴", blurb: "載你飛出低谷" },
  { id: "beast_ssr_tiger", pool: "beast", rarity: "SSR", name: "財閥白虎", blurb: "合約跟獠牙一樣尖" },
  { id: "beast_ssr_dragonling", pool: "beast", rarity: "SSR", name: "創業幼龍", blurb: "融資輪次就是進化" },
  { id: "beast_ur_qilin", pool: "beast", rarity: "UR", name: "萬界麒麟", blurb: "榜首的吉祥物本體" },
  { id: "beast_ur_voidwolf", pool: "beast", rarity: "UR", name: "虛空蒼狼", blurb: "吞掉所有外掛數據" },
] as const;

const UNIT_BY_ID = new Map(GACHA_UNITS.map((u) => [u.id, u]));

export function getGachaUnit(id: string): GachaUnitDef | undefined {
  return UNIT_BY_ID.get(id);
}

export function unitsForPool(pool: GachaPoolId): GachaUnitDef[] {
  return GACHA_UNITS.filter((u) => u.pool === pool);
}

export function emptyPoolPity(): PoolPityState {
  return { pity_ssr_count: 0, pity_ur_count: 0, owned: {} };
}

export function createDefaultGachaState(): GachaState {
  return { ghost: emptyPoolPity(), beast: emptyPoolPity() };
}

function asObject(raw: unknown): Record<string, unknown> {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  return {};
}

function normalizeOwned(raw: unknown): Record<string, OwnedUnit> {
  const obj = asObject(raw);
  const out: Record<string, OwnedUnit> = {};
  for (const [id, value] of Object.entries(obj)) {
    if (!UNIT_BY_ID.has(id)) continue;
    const row = asObject(value);
    const stars = Math.min(
      GACHA_MAX_STARS,
      Math.max(1, Math.floor(sanitizeNumber(row.stars, 1)))
    );
    const copies = Math.max(0, Math.floor(sanitizeNumber(row.copies, 0)));
    out[id] = { stars, copies };
  }
  return out;
}

export function normalizePoolPity(raw: unknown): PoolPityState {
  const obj = asObject(raw);
  return {
    pity_ssr_count: Math.min(
      GACHA_PITY_UR,
      Math.max(0, Math.floor(sanitizeNumber(obj.pity_ssr_count, 0)))
    ),
    pity_ur_count: Math.min(
      GACHA_PITY_UR,
      Math.max(0, Math.floor(sanitizeNumber(obj.pity_ur_count, 0)))
    ),
    owned: normalizeOwned(obj.owned),
  };
}

export function normalizeGachaState(raw: unknown): GachaState {
  const obj = asObject(raw);
  return {
    ghost: normalizePoolPity(obj.ghost),
    beast: normalizePoolPity(obj.beast),
  };
}

function secureUnitRandom(): number {
  if (typeof crypto !== "undefined" && "getRandomValues" in crypto) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0]! / 0x1_0000_0000;
  }
  return Math.random();
}

function pickRarityByWeights(
  weights: Partial<Record<GachaRarity, number>>,
  rand = secureUnitRandom()
): GachaRarity {
  const entries = (Object.keys(weights) as GachaRarity[]).filter(
    (r) => (weights[r] || 0) > 0
  );
  const total = entries.reduce((s, r) => s + (weights[r] || 0), 0);
  if (total <= 0) return "R";
  let cursor = Math.max(0, Math.min(0.999999, rand)) * total;
  for (const rarity of entries) {
    cursor -= weights[rarity] || 0;
    if (cursor <= 0) return rarity;
  }
  return entries[entries.length - 1] || "R";
}

function pickUnit(
  pool: GachaPoolId,
  rarity: GachaRarity,
  rand = secureUnitRandom()
): GachaUnitDef {
  const poolUnits = unitsForPool(pool).filter((u) => u.rarity === rarity);
  if (poolUnits.length === 0) {
    const fallback = unitsForPool(pool);
    return fallback[0]!;
  }
  const idx = Math.floor(rand * poolUnits.length) % poolUnits.length;
  return poolUnits[idx]!;
}

export type SummonPullResult = {
  unit: GachaUnitDef;
  rarity: GachaRarity;
  newStars: number;
  isNew: boolean;
  pityForced: "none" | "ssr" | "ur";
};

export type SummonBatchResult = {
  pulls: SummonPullResult[];
  pool: PoolPityState;
  cost: number;
  pity_ssr_count: number;
  pity_ur_count: number;
  untilSsr: number;
  untilUr: number;
};

export function pityCountdown(pool: PoolPityState): {
  untilSsr: number;
  untilUr: number;
} {
  return {
    untilSsr: Math.max(1, GACHA_PITY_SSR - pool.pity_ssr_count),
    untilUr: Math.max(1, GACHA_PITY_UR - pool.pity_ur_count),
  };
}

function applyOwnedPull(
  owned: Record<string, OwnedUnit>,
  unit: GachaUnitDef
): { owned: Record<string, OwnedUnit>; newStars: number; isNew: boolean } {
  const prev = owned[unit.id];
  if (!prev) {
    return {
      owned: { ...owned, [unit.id]: { stars: 1, copies: 0 } },
      newStars: 1,
      isNew: true,
    };
  }
  const copies = prev.copies + 1;
  const stars = Math.min(GACHA_MAX_STARS, prev.stars + (prev.stars < GACHA_MAX_STARS ? 1 : 0));
  return {
    owned: { ...owned, [unit.id]: { stars, copies } },
    newStars: stars,
    isNew: false,
  };
}

/** 單抽（含保底推進）；可重複呼叫組成十連 */
export function rollOnePull(
  poolId: GachaPoolId,
  pool: PoolPityState
): { pull: SummonPullResult; pool: PoolPityState } {
  let pity_ssr_count = pool.pity_ssr_count + 1;
  let pity_ur_count = pool.pity_ur_count + 1;
  let pityForced: SummonPullResult["pityForced"] = "none";
  let rarity: GachaRarity;

  if (pity_ur_count >= GACHA_PITY_UR) {
    rarity = "UR";
    pityForced = "ur";
  } else if (pity_ssr_count >= GACHA_PITY_SSR) {
    rarity = pickRarityByWeights({
      SSR: GACHA_WEIGHT_BP.SSR,
      UR: GACHA_WEIGHT_BP.UR,
    });
    pityForced = "ssr";
  } else {
    rarity = pickRarityByWeights(GACHA_WEIGHT_BP);
  }

  if (rarity === "UR") {
    pity_ur_count = 0;
    pity_ssr_count = 0;
  } else if (rarity === "SSR") {
    pity_ssr_count = 0;
  }

  const unit = pickUnit(poolId, rarity);
  const applied = applyOwnedPull(pool.owned, unit);

  return {
    pull: {
      unit,
      rarity,
      newStars: applied.newStars,
      isNew: applied.isNew,
      pityForced,
    },
    pool: {
      pity_ssr_count,
      pity_ur_count,
      owned: applied.owned,
    },
  };
}

export function performSummon(input: {
  poolId: GachaPoolId;
  count: 1 | 10;
  gacha: GachaState;
}): SummonBatchResult {
  let pool = input.gacha[input.poolId];
  const pulls: SummonPullResult[] = [];
  const n = input.count === 10 ? 10 : 1;
  for (let i = 0; i < n; i += 1) {
    const rolled = rollOnePull(input.poolId, pool);
    pool = rolled.pool;
    pulls.push(rolled.pull);
  }
  const cost = n === 10 ? GACHA_TEN_COST : GACHA_SINGLE_COST;
  const cd = pityCountdown(pool);
  return {
    pulls,
    pool,
    cost,
    pity_ssr_count: pool.pity_ssr_count,
    pity_ur_count: pool.pity_ur_count,
    untilSsr: cd.untilSsr,
    untilUr: cd.untilUr,
  };
}

export function unitCombatPower(unit: GachaUnitDef, owned: OwnedUnit): number {
  const starMul = 1 + Math.max(0, owned.stars - 1) * 0.28;
  const copyBonus = Math.min(20, owned.copies) * 0.02;
  return GACHA_POWER_BY_RARITY[unit.rarity] * starMul * (1 + copyBonus);
}

export function collectionPowerForPool(pool: PoolPityState): number {
  let total = 0;
  for (const [id, owned] of Object.entries(pool.owned)) {
    const def = getGachaUnit(id);
    if (!def) continue;
    total += unitCombatPower(def, owned);
  }
  return clampNonNegative(total);
}

export function collectionPowerBreakdown(gacha: GachaState): {
  ghost: number;
  beast: number;
  total: number;
} {
  const ghost = collectionPowerForPool(gacha.ghost);
  const beast = collectionPowerForPool(gacha.beast);
  return { ghost, beast, total: ghost + beast };
}

export function withUpdatedGacha(
  state: RebirthGameState,
  gacha: GachaState
): RebirthGameState {
  return { ...state, gacha };
}

export function summonCostLabel(count: 1 | 10): string {
  return count === 10
    ? `${GACHA_TEN_COST.toLocaleString("zh-TW")}（十連）`
    : `${GACHA_SINGLE_COST.toLocaleString("zh-TW")}（單抽）`;
}
