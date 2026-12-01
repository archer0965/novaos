import {
  DAILY_PACK_BREAKTHROUGH_MATERIALS,
  OFFLINE_FULL_HOURS,
  REBIRTH_GAME_PRODUCTS,
  SEASON_PASS_BOOST_GRANT,
  TRACK_IDS,
  type RebirthGameSku,
} from "@/lib/rebirth-game/constants";
import { totalProductionPerSecond } from "@/lib/rebirth-game/economy";
import {
  addTrackAssets,
  levelsMap,
  normalizeGameState,
  normalizeTalentLevels,
  taipeiDateString,
  type RebirthGameState,
  type TalentLevels,
} from "@/lib/rebirth-game/game-state";
import { extendAdFreeExpiry } from "@/lib/rebirth-game/offline";

export type FulfillmentProfile = {
  game_state: unknown;
  talent_levels: unknown;
  prestige_points: number | string | null;
  ad_free_expires_at: string | null;
  season_pass_active: boolean | null;
};

export type FulfillmentResult = {
  sku: RebirthGameSku;
  game_state: RebirthGameState;
  ad_free_expires_at: string | null;
  season_pass_active: boolean;
  wealth_score: number;
  ghost_score: number;
  beast_score: number;
  total_score: number;
  granted: Record<string, number | string | boolean>;
};

function scoresFromState(state: RebirthGameState) {
  return {
    wealth_score: state.wealthAssets,
    ghost_score: state.ghostAssets,
    beast_score: state.beastAssets,
    total_score:
      state.wealthAssets + state.ghostAssets + state.beastAssets,
  };
}

function grantOneDayIdle(input: {
  state: RebirthGameState;
  talents: TalentLevels;
  prestigePoints: number;
  seasonPassActive: boolean;
}): { state: RebirthGameState; gained: number } {
  const rate = totalProductionPerSecond({
    levels: levelsMap(input.state),
    talents: input.talents,
    prestigePoints: input.prestigePoints,
    seasonPassActive: input.seasonPassActive,
  });
  const gained = rate * OFFLINE_FULL_HOURS * 3600;
  const share = gained / TRACK_IDS.length;
  let state = input.state;
  for (const track of TRACK_IDS) {
    state = addTrackAssets(state, track, share);
  }
  return { state, gained };
}

/**
 * 將已驗證的綠界訂單套用到 game_profiles（純函式，不含 DB／冪等）。
 * 呼叫端必須先完成簽章驗證與 trade 冪等鎖定。
 */
export function applyPurchaseFulfillment(input: {
  sku: RebirthGameSku;
  profile: FulfillmentProfile;
  now?: Date;
}): FulfillmentResult {
  const now = input.now ?? new Date();
  let state = normalizeGameState(input.profile.game_state, now);
  const talents = normalizeTalentLevels(input.profile.talent_levels);
  const prestigePoints = Number(input.profile.prestige_points) || 0;
  let adFree = input.profile.ad_free_expires_at;
  let seasonPass = Boolean(input.profile.season_pass_active);
  const granted: Record<string, number | string | boolean> = {};

  if (input.sku === "ad_free_monthly") {
    adFree = extendAdFreeExpiry(
      adFree,
      REBIRTH_GAME_PRODUCTS.ad_free_monthly.days,
      now
    );
    granted.ad_free_expires_at = adFree;
    granted.days_added = REBIRTH_GAME_PRODUCTS.ad_free_monthly.days;
  } else if (input.sku === "season_pass") {
    seasonPass = true;
    state = {
      ...state,
      seasonPassBoosts: state.seasonPassBoosts + SEASON_PASS_BOOST_GRANT,
    };
    granted.season_pass_active = true;
    granted.season_pass_boosts_added = SEASON_PASS_BOOST_GRANT;
  } else if (input.sku === "daily_pack") {
    const day = taipeiDateString(now);
    if (state.dailyPackResetDate !== day) {
      state.dailyPackPurchases = 0;
      state.dailyPackResetDate = day;
    }
    if (
      state.dailyPackPurchases >= REBIRTH_GAME_PRODUCTS.daily_pack.dailyLimit
    ) {
      throw new Error("今日每日限購包已購買過");
    }
    const idle = grantOneDayIdle({
      state,
      talents,
      prestigePoints,
      seasonPassActive: seasonPass,
    });
    state = {
      ...idle.state,
      breakthroughMaterials:
        idle.state.breakthroughMaterials + DAILY_PACK_BREAKTHROUGH_MATERIALS,
      dailyPackPurchases: state.dailyPackPurchases + 1,
      dailyPackResetDate: day,
    };
    granted.idle_gained = idle.gained;
    granted.breakthrough_materials = DAILY_PACK_BREAKTHROUGH_MATERIALS;
    granted.daily_pack_purchases = state.dailyPackPurchases;
  }

  const scores = scoresFromState(state);
  return {
    sku: input.sku,
    game_state: state,
    ad_free_expires_at: adFree,
    season_pass_active: seasonPass,
    ...scores,
    granted,
  };
}
