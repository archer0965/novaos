import { NextResponse } from "next/server";
import { z } from "zod";
import {
  applyServerGameAction,
  GameActionError,
} from "@/lib/rebirth-game/server-authority";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bodySchema = z.object({
  action: z.enum([
    "settle_offline",
    "free_boost",
    "upgrade",
    "prestige",
    "breakthrough",
    "talent",
    "trigger",
    "check_daily_pack",
  ]),
  track: z.enum(["wealth", "ghost", "beast"]).optional(),
  claimDouble: z.boolean().optional(),
});

export async function POST(request: Request) {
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
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "動作參數無效" }, { status: 400 });
    }

    const { profile, result } = await applyServerGameAction({
      userId: user.id,
      action: parsed.data.action,
      track: parsed.data.track,
      claimDouble: parsed.data.claimDouble,
      displayName:
        (user.user_metadata?.shop_name as string | undefined) ||
        user.email?.split("@")[0] ||
        null,
    });

    return NextResponse.json({
      ok: true,
      action: parsed.data.action,
      result,
      profile,
      serverTime: new Date().toISOString(),
    });
  } catch (error) {
    if (error instanceof GameActionError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status }
      );
    }
    console.error("[rebirth-game/action]", error);
    return NextResponse.json(
      { error: "遊戲動作失敗", code: "SERVER_ERROR" },
      { status: 500 }
    );
  }
}
