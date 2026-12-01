import { createAdminClient } from "@/lib/supabase/admin";
import {
  clientIpFromRequest,
  consumeRateLimit,
  jsonWithGameHeaders,
  rateLimitResponse,
  rejectIfDisallowedOrigin,
} from "@/lib/rebirth-game/security";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function OPTIONS(request: Request) {
  const blocked = rejectIfDisallowedOrigin(request);
  if (blocked) return blocked;
  return jsonWithGameHeaders(request, { ok: true });
}

export async function GET(request: Request) {
  try {
    const blocked = rejectIfDisallowedOrigin(request);
    if (blocked) return blocked;

    const rate = consumeRateLimit(
      "leaderboard",
      clientIpFromRequest(request)
    );
    if (!rate.ok) {
      return rateLimitResponse(request, rate.retryAfterSec);
    }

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
      const fallback = await admin
        .from("game_profiles")
        .select(
          "user_id, display_name, title, realm_stage, wealth_score, ghost_score, beast_score, total_score, prestige_count, updated_at"
        )
        .order(orderColumn, { ascending: false })
        .limit(limit);
      if (fallback.error) {
        return jsonWithGameHeaders(
          request,
          { error: fallback.error.message },
          { status: 500 }
        );
      }
      return jsonWithGameHeaders(request, {
        track: orderColumn,
        rows: fallback.data || [],
        readOnly: true,
      });
    }

    return jsonWithGameHeaders(request, {
      track: orderColumn,
      rows: data || [],
      readOnly: true,
    });
  } catch (error) {
    console.error("[rebirth-game/leaderboard]", error);
    return jsonWithGameHeaders(
      request,
      { error: "無法讀取排行榜" },
      { status: 500 }
    );
  }
}
