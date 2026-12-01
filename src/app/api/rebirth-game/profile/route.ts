import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createDefaultGameState,
  ensureGameProfile,
} from "@/lib/rebirth-game";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const renameSchema = z.object({
  display_name: z.string().trim().min(1).max(40),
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
      serverTime: new Date().toISOString(),
      authority: {
        progressionWrites: "api/rebirth-game/action",
        mergeGuest: "api/rebirth-game/merge",
        profilePut: "display_name_only",
      },
    });
  } catch (error) {
    console.error("[rebirth-game/profile GET]", error);
    return NextResponse.json(
      { error: "無法讀取遊戲存檔" },
      { status: 500 }
    );
  }
}

/**
 * 僅允許更新顯示名稱。
 * 數值／境界／排行榜分數必須走 /api/rebirth-game/action（伺服器權威）。
 */
export async function PUT(request: Request) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        {
          error: "請先登入",
          code: "AUTH_REQUIRED",
          loginPath: `/login?next=${encodeURIComponent("/rebirth-game")}`,
        },
        { status: 401 }
      );
    }

    const json = await request.json().catch(() => ({}));

    // 拒絕舊版「整包覆寫存檔」payload，避免前端誤用竄改排行榜
    if (
      json.game_state != null ||
      json.talent_levels != null ||
      json.prestige_points != null ||
      json.prestige_count != null ||
      json.realm_stage != null ||
      json.wealth_score != null ||
      json.total_score != null
    ) {
      return NextResponse.json(
        {
          error:
            "進度欄位不可透過 profile PUT 寫入，請改呼叫 /api/rebirth-game/action 或 /merge",
          code: "USE_ACTION_API",
        },
        { status: 400 }
      );
    }

    const parsed = renameSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "僅支援更新 display_name" },
        { status: 400 }
      );
    }

    await ensureGameProfile({
      userId: user.id,
      displayName:
        (user.user_metadata?.shop_name as string | undefined) ||
        user.email?.split("@")[0] ||
        null,
    });

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("game_profiles")
      .update({ display_name: parsed.data.display_name })
      .eq("user_id", user.id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const { mapGameProfileRow } = await import("@/lib/rebirth-game/profile");
    return NextResponse.json({
      authenticated: true,
      userId: user.id,
      profile: mapGameProfileRow(data as Record<string, unknown>),
    });
  } catch (error) {
    console.error("[rebirth-game/profile PUT]", error);
    return NextResponse.json(
      { error: "無法更新顯示名稱" },
      { status: 500 }
    );
  }
}
