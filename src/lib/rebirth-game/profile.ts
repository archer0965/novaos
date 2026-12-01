import { createAdminClient } from "@/lib/supabase/admin";
import { realmTitle } from "@/lib/rebirth-game/constants";
import { classifyGameError } from "@/lib/rebirth-game/errors";
import {
  createDefaultGameState,
  isZeroAssetShellState,
  normalizeGameState,
  normalizeTalentLevels,
  STARTER_ASSETS,
  totalAssets,
  withStarterAssets,
  type RebirthGameState,
  type TalentLevels,
} from "@/lib/rebirth-game/game-state";
import { normalizeRealmStage } from "@/lib/rebirth-game/realms";

export type GameProfileRow = {
  user_id: string;
  display_name: string;
  title: string;
  realm_stage: number;
  wealth_score: number;
  ghost_score: number;
  beast_score: number;
  total_score: number;
  prestige_count: number;
  prestige_points: number;
  talent_levels: TalentLevels;
  game_state: RebirthGameState;
  ad_free_expires_at: string | null;
  season_pass_active: boolean;
  created_at: string | null;
  updated_at: string;
};

export function mapGameProfileRow(row: Record<string, unknown>): GameProfileRow {
  const state = normalizeGameState(row.game_state);
  return {
    user_id: String(row.user_id),
    display_name: String(row.display_name || ""),
    title: String(row.title || realmTitle(1)),
    realm_stage: normalizeRealmStage(row.realm_stage),
    wealth_score: Number(row.wealth_score) || state.wealthAssets,
    ghost_score: Number(row.ghost_score) || state.ghostAssets,
    beast_score: Number(row.beast_score) || state.beastAssets,
    total_score: Number(row.total_score) || totalAssets(state),
    prestige_count: Math.max(0, Math.floor(Number(row.prestige_count) || 0)),
    prestige_points: Math.max(0, Number(row.prestige_points) || 0),
    talent_levels: normalizeTalentLevels(row.talent_levels),
    game_state: state,
    ad_free_expires_at:
      typeof row.ad_free_expires_at === "string"
        ? row.ad_free_expires_at
        : null,
    season_pass_active: Boolean(row.season_pass_active),
    created_at:
      typeof row.created_at === "string" ? row.created_at : null,
    updated_at:
      typeof row.updated_at === "string"
        ? row.updated_at
        : new Date().toISOString(),
  };
}

/**
 * 綠界冪等表 ecpay_processed_trades.seller_id → profiles.id。
 * Google／Email 登入理論上會由 handle_new_user 建 profiles；此處再保險一次。
 */
export async function ensureHubProfile(input: {
  userId: string;
  displayName?: string | null;
}): Promise<void> {
  const admin = createAdminClient();
  const { data: existing, error: readError } = await admin
    .from("profiles")
    .select("id")
    .eq("id", input.userId)
    .maybeSingle();
  if (readError) throw new Error(readError.message);
  if (existing) return;

  const shopName = (input.displayName || "").trim().slice(0, 80);
  const { error: insertError } = await admin.from("profiles").insert({
    id: input.userId,
    shop_name: shopName,
  });
  if (insertError && insertError.code !== "23505") {
    throw new Error(insertError.message);
  }
}

function scoresFromStarterState(state: RebirthGameState) {
  return {
    wealth_score: state.wealthAssets,
    ghost_score: state.ghostAssets,
    beast_score: state.beastAssets,
    total_score: totalAssets(state),
  };
}

/**
 * 救援全 0 空殼：等級／資產皆 0 且未轉生時補發新手包。
 * 不因 guestMergedAt／lastTriggerAt 擋下——舊版曾把空檔標成已合併。
 */
async function grantStarterKitIfEmpty(
  admin: ReturnType<typeof createAdminClient>,
  row: GameProfileRow
): Promise<GameProfileRow> {
  if (
    row.prestige_count > 0 ||
    row.prestige_points > 0 ||
    !isZeroAssetShellState(row.game_state)
  ) {
    return row;
  }

  const state = withStarterAssets(row.game_state);
  const scores = scoresFromStarterState(state);
  const { data, error } = await admin
    .from("game_profiles")
    .update({
      game_state: state,
      ...scores,
    })
    .eq("user_id", row.user_id)
    .select("*")
    .maybeSingle();

  if (error || !data) {
    console.warn(
      "[rebirth-game] starter kit persist failed; returning in-memory heal",
      error?.message
    );
    // 補發失敗不阻擋讀檔：回傳記憶體內含新手包的狀態
    return {
      ...row,
      game_state: state,
      wealth_score: scores.wealth_score,
      ghost_score: scores.ghost_score,
      beast_score: scores.beast_score,
      total_score: scores.total_score,
    };
  }
  return mapGameProfileRow(data as Record<string, unknown>);
}

export async function ensureGameProfile(input: {
  userId: string;
  displayName?: string | null;
}): Promise<GameProfileRow> {
  try {
    await ensureHubProfile(input);

    const admin = createAdminClient();
    const { data: existing, error: readError } = await admin
      .from("game_profiles")
      .select("*")
      .eq("user_id", input.userId)
      .maybeSingle();

    if (readError) {
      throw new Error(readError.message);
    }
    if (existing) {
      const mapped = mapGameProfileRow(existing as Record<string, unknown>);
      return grantStarterKitIfEmpty(admin, mapped);
    }

    const now = new Date();
    const state = createDefaultGameState(now);
    const displayName = (input.displayName || "").trim() || "旅人";
    const scores = scoresFromStarterState(state);
    const insert = {
      user_id: input.userId,
      display_name: displayName,
      title: realmTitle(1),
      realm_stage: 1,
      ...scores,
      prestige_count: 0,
      prestige_points: 0,
      talent_levels: { wealth: 0, ghost: 0, beast: 0 },
      game_state: state,
      ad_free_expires_at: null,
      season_pass_active: false,
    };

    const { data: created, error: insertError } = await admin
      .from("game_profiles")
      .insert(insert)
      .select("*")
      .single();

    if (insertError) {
      // Race: another request created the row
      if (insertError.code === "23505") {
        const { data: again } = await admin
          .from("game_profiles")
          .select("*")
          .eq("user_id", input.userId)
          .maybeSingle();
        if (again) {
          const mapped = mapGameProfileRow(again as Record<string, unknown>);
          return grantStarterKitIfEmpty(admin, mapped);
        }
      }
      throw new Error(insertError.message);
    }
    return mapGameProfileRow(created as Record<string, unknown>);
  } catch (error) {
    const classified = classifyGameError(error);
    const enriched = new Error(classified.message);
    (enriched as Error & { code?: string; detail?: string }).code =
      classified.code;
    (enriched as Error & { code?: string; detail?: string }).detail =
      classified.detail;
    throw enriched;
  }
}

export async function claimRebirthGameTrade(input: {
  merchantTradeNo: string;
  userId: string;
  planField: string;
  rtnCode: string;
}): Promise<"claimed" | "duplicate"> {
  const admin = createAdminClient();
  const { error } = await admin.from("ecpay_processed_trades").insert({
    merchant_trade_no: input.merchantTradeNo,
    seller_id: input.userId,
    rtn_code: input.rtnCode,
    plan_field: input.planField,
  });
  if (!error) return "claimed";
  if (error.code === "23505") return "duplicate";
  throw new Error(error.message);
}

export async function releaseRebirthGameTradeClaim(
  merchantTradeNo: string
): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin
    .from("ecpay_processed_trades")
    .delete()
    .eq("merchant_trade_no", merchantTradeNo);
  if (error) throw new Error(error.message);
}

export async function updateGameProfileAfterFulfillment(input: {
  userId: string;
  game_state: RebirthGameState;
  ad_free_expires_at: string | null;
  season_pass_active: boolean;
  wealth_score: number;
  ghost_score: number;
  beast_score: number;
  total_score: number;
}): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin
    .from("game_profiles")
    .update({
      game_state: input.game_state,
      ad_free_expires_at: input.ad_free_expires_at,
      season_pass_active: input.season_pass_active,
      wealth_score: input.wealth_score,
      ghost_score: input.ghost_score,
      beast_score: input.beast_score,
      total_score: input.total_score,
    })
    .eq("user_id", input.userId);
  if (error) throw new Error(error.message);
}
