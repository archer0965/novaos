import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createDefaultGameState,
  ensureGameProfile,
  normalizeGameState,
  normalizeTalentLevels,
  realmTitle,
  totalAssets,
} from "@/lib/rebirth-game";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const syncSchema = z.object({
  display_name: z.string().trim().max(40).optional(),
  title: z.string().trim().max(40).optional(),
  realm_stage: z.number().int().min(1).max(5).optional(),
  prestige_count: z.number().int().min(0).optional(),
  prestige_points: z.number().min(0).optional(),
  talent_levels: z
    .object({
      wealth: z.number().int().min(0),
      ghost: z.number().int().min(0),
      beast: z.number().int().min(0),
    })
    .optional(),
  game_state: z.unknown().optional(),
});

export async function GET() {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        {
          authenticated: false,
          localPlay: true,
          message: "未登入可本地試玩；存檔同步、上榜與購買需登入。",
          defaultState: createDefaultGameState(),
        },
        { status: 200 }
      );
    }

    const profile = await ensureGameProfile({
      userId: user.id,
      displayName:
        (user.user_metadata?.shop_name as string | undefined) ||
        user.email?.split("@")[0] ||
        null,
    });

    return NextResponse.json({
      authenticated: true,
      userId: user.id,
      profile,
    });
  } catch (error) {
    console.error("[rebirth-game/profile GET]", error);
    return NextResponse.json(
      { error: "無法讀取遊戲存檔" },
      { status: 500 }
    );
  }
}

/** 登入後同步本地試玩進度（覆蓋雲端存檔的進度欄位；不覆寫付費權益） */
export async function PUT(request: Request) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        {
          error: "請先登入以同步存檔",
          code: "AUTH_REQUIRED",
          loginPath: `/login?next=${encodeURIComponent("/rebirth-game")}`,
        },
        { status: 401 }
      );
    }

    const json = await request.json().catch(() => ({}));
    const parsed = syncSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "存檔格式無效" }, { status: 400 });
    }

    const existing = await ensureGameProfile({
      userId: user.id,
      displayName:
        (user.user_metadata?.shop_name as string | undefined) ||
        user.email?.split("@")[0] ||
        null,
    });

    const state = normalizeGameState(
      parsed.data.game_state ?? existing.game_state
    );
    // Preserve IAP-granted boosts / purchase counters from server when higher
    state.seasonPassBoosts = Math.max(
      state.seasonPassBoosts,
      existing.game_state.seasonPassBoosts
    );
    state.dailyPackPurchases = Math.max(
      state.dailyPackPurchases,
      existing.game_state.dailyPackPurchases
    );
    state.breakthroughMaterials = Math.max(
      state.breakthroughMaterials,
      existing.game_state.breakthroughMaterials
    );

    const talents = normalizeTalentLevels(
      parsed.data.talent_levels ?? existing.talent_levels
    );
    const realmStage = parsed.data.realm_stage ?? existing.realm_stage;
    const update = {
      display_name:
        parsed.data.display_name?.trim() ||
        existing.display_name ||
        "旅人",
      title: parsed.data.title?.trim() || realmTitle(realmStage),
      realm_stage: realmStage,
      prestige_count: Math.max(
        existing.prestige_count,
        parsed.data.prestige_count ?? existing.prestige_count
      ),
      prestige_points: Math.max(
        existing.prestige_points,
        parsed.data.prestige_points ?? existing.prestige_points
      ),
      talent_levels: talents,
      game_state: state,
      wealth_score: state.wealthAssets,
      ghost_score: state.ghostAssets,
      beast_score: state.beastAssets,
      total_score: totalAssets(state),
      // Never let client wipe paid entitlements
      ad_free_expires_at: existing.ad_free_expires_at,
      season_pass_active: existing.season_pass_active,
    };

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("game_profiles")
      .update(update)
      .eq("user_id", user.id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      authenticated: true,
      userId: user.id,
      profile: {
        ...data,
        talent_levels: normalizeTalentLevels(data.talent_levels),
        game_state: normalizeGameState(data.game_state),
      },
    });
  } catch (error) {
    console.error("[rebirth-game/profile PUT]", error);
    return NextResponse.json(
      { error: "無法同步遊戲存檔" },
      { status: 500 }
    );
  }
}
