import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const track = (searchParams.get("track") || "total").toLowerCase();
    const limit = Math.min(
      100,
      Math.max(1, Number(searchParams.get("limit") || 20))
    );

    const orderColumn =
      track === "wealth"
        ? "wealth_score"
        : track === "ghost"
          ? "ghost_score"
          : track === "beast"
            ? "beast_score"
            : "total_score";

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("game_leaderboard")
      .select(
        "user_id, display_name, title, realm_stage, wealth_score, ghost_score, beast_score, total_score, prestige_count, updated_at"
      )
      .order(orderColumn, { ascending: false })
      .limit(limit);

    if (error) {
      // View may not exist until migration applied — fall back to table subset
      const fallback = await admin
        .from("game_profiles")
        .select(
          "user_id, display_name, title, realm_stage, wealth_score, ghost_score, beast_score, total_score, prestige_count, updated_at"
        )
        .order(orderColumn, { ascending: false })
        .limit(limit);
      if (fallback.error) {
        return NextResponse.json(
          { error: fallback.error.message },
          { status: 500 }
        );
      }
      return NextResponse.json({
        track: orderColumn,
        rows: fallback.data || [],
      });
    }

    return NextResponse.json({ track: orderColumn, rows: data || [] });
  } catch (error) {
    console.error("[rebirth-game/leaderboard]", error);
    return NextResponse.json({ error: "無法讀取排行榜" }, { status: 500 });
  }
}
