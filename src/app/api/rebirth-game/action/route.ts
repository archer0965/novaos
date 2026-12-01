import { z } from "zod";
import {
  applyServerGameAction,
  GameActionError,
} from "@/lib/rebirth-game/server-authority";
import { classifyGameError } from "@/lib/rebirth-game/errors";
import {
  clientIpFromRequest,
  consumeRateLimit,
  findTamperPayloadKeys,
  jsonWithGameHeaders,
  logSecurityAnomaly,
  rateLimitResponse,
  rejectIfDisallowedOrigin,
} from "@/lib/rebirth-game/security";
import { rebirthGameLoginPath } from "@/lib/rebirth-game";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bodySchema = z
  .object({
    action: z.enum([
      "settle_offline",
      "free_boost",
      "upgrade",
      "prestige",
      "breakthrough",
      "talent",
      "trigger",
      "summon",
      "ack_terms",
      "check_daily_pack",
    ]),
    track: z.enum(["wealth", "ghost", "beast"]).optional(),
    claimDouble: z.boolean().optional(),
    pool: z.enum(["ghost", "beast"]).optional(),
    count: z.union([z.literal(1), z.literal(10)]).optional(),
  })
  .strict();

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
          error: "請先登入",
          code: "AUTH_REQUIRED",
          loginPath: rebirthGameLoginPath(),
        },
        { status: 401 }
      );
    }

    const rate = consumeRateLimit(
      "action",
      `${user.id}:${clientIpFromRequest(request)}`
    );
    if (!rate.ok) {
      return rateLimitResponse(request, rate.retryAfterSec);
    }

    const json = (await request.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;
    const tampered = findTamperPayloadKeys(json);
    if (tampered.length > 0) {
      await logSecurityAnomaly({
        userId: user.id,
        action: "tamper_payload_rejected",
        meta: { keys: tampered, ip: clientIpFromRequest(request) },
      });
      return jsonWithGameHeaders(
        request,
        {
          error: "禁止傳送遊戲數值；僅允許動作指令",
          code: "TAMPER_REJECTED",
          keys: tampered,
        },
        { status: 400 }
      );
    }

    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return jsonWithGameHeaders(
        request,
        { error: "動作參數無效", code: "BAD_ACTION" },
        { status: 400 }
      );
    }

    const { profile, result } = await applyServerGameAction({
      userId: user.id,
      action: parsed.data.action,
      track: parsed.data.track,
      claimDouble: parsed.data.claimDouble,
      pool: parsed.data.pool,
      count: parsed.data.count,
      displayName:
        (user.user_metadata?.shop_name as string | undefined) ||
        user.email?.split("@")[0] ||
        null,
    });

    return jsonWithGameHeaders(request, {
      ok: true,
      action: parsed.data.action,
      result,
      profile,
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
    console.error("[rebirth-game/action]", classified.code, error);
    // 永遠回傳可診斷的中文 error + code + detail（避免前端只看到「遊戲動作失敗」）
    return jsonWithGameHeaders(
      request,
      {
        error: classified.message,
        code: classified.code,
        detail: classified.detail || classified.message,
      },
      { status: 500 }
    );
  }
}
