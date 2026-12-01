import { z } from "zod";
import { rebirthGameLoginPath } from "@/lib/rebirth-game";
import { classifyGameError } from "@/lib/rebirth-game/errors";
import {
  GameActionError,
  mergeGuestSaveToServer,
} from "@/lib/rebirth-game/server-authority";
import {
  clientIpFromRequest,
  consumeRateLimit,
  jsonWithGameHeaders,
  rateLimitResponse,
  rejectIfDisallowedOrigin,
} from "@/lib/rebirth-game/security";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bodySchema = z.object({
  displayName: z.string().trim().max(40).optional(),
  realmStage: z.number().int().min(1).max(5).optional(),
  title: z.string().trim().max(40).optional(),
  prestigeCount: z.number().int().min(0).optional(),
  prestigePoints: z.number().min(0).optional(),
  talents: z
    .object({
      wealth: z.number().int().min(0),
      ghost: z.number().int().min(0),
      beast: z.number().int().min(0),
    })
    .optional(),
  state: z.unknown().optional(),
});

/**
 * 登入後把訪客本地試玩進度安全合併進 game_profiles。
 * 雲端已有進度／已合併過 → 伺服器權威；匯入仍經物理極限與硬上限夾殺。
 */
export async function OPTIONS(request: Request) {
  const blocked = rejectIfDisallowedOrigin(request);
  if (blocked) return blocked;
  return jsonWithGameHeaders(request, { ok: true });
}

export async function POST(request: Request) {
  try {
    const blocked = rejectIfDisallowedOrigin(request);
    if (blocked) return blocked;

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return jsonWithGameHeaders(
        request,
        {
          error: "請先登入以合併本地進度",
          code: "AUTH_REQUIRED",
          loginPath: rebirthGameLoginPath(),
        },
        { status: 401 }
      );
    }

    const rate = consumeRateLimit(
      "merge",
      `${user.id}:${clientIpFromRequest(request)}`
    );
    if (!rate.ok) {
      return rateLimitResponse(request, rate.retryAfterSec);
    }

    const json = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return jsonWithGameHeaders(
        request,
        { error: "本地存檔格式無效", code: "BAD_PAYLOAD" },
        { status: 400 }
      );
    }

    const outcome = await mergeGuestSaveToServer({
      userId: user.id,
      displayName:
        parsed.data.displayName ||
        (user.user_metadata?.shop_name as string | undefined) ||
        user.email?.split("@")[0] ||
        null,
      local: parsed.data,
    });

    return jsonWithGameHeaders(request, {
      ok: true,
      merged: outcome.merged,
      reason: outcome.reason,
      profile: outcome.profile,
      message:
        outcome.reason === "imported_guest"
          ? "已將本地試玩進度安全匯入雲端；之後以伺服器存檔為準。"
          : outcome.reason === "already_merged"
            ? "此帳號已合併過本地進度，改以伺服器存檔為準。"
            : "雲端進度較新或已含付費／成長，已保留伺服器存檔（未覆蓋訪客檔）。",
      serverTime: new Date().toISOString(),
    });
  } catch (error) {
    if (error instanceof GameActionError) {
      return jsonWithGameHeaders(
        request,
        { error: error.message, code: error.code },
        { status: error.status }
      );
    }
    const classified = classifyGameError(error);
    console.error("[rebirth-game/merge]", classified.code, error);
    return jsonWithGameHeaders(
      request,
      {
        error: classified.message.startsWith("遊戲動作失敗")
          ? `合併存檔失敗：${classified.detail || classified.message}`
          : classified.message,
        code: classified.code,
        detail: classified.detail,
      },
      { status: 500 }
    );
  }
}
