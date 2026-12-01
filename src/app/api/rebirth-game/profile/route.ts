import { z } from "zod";
import {
  createDefaultGameState,
  ensureGameProfile,
  mapGameProfileRow,
  rebirthGameLoginPath,
} from "@/lib/rebirth-game";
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
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const renameSchema = z
  .object({
    display_name: z.string().trim().min(1).max(40),
  })
  .strict();

export async function OPTIONS(request: Request) {
  const blocked = rejectIfDisallowedOrigin(request);
  if (blocked) return blocked;
  return jsonWithGameHeaders(request, { ok: true });
}

export async function GET(request: Request) {
  try {
    const blocked = rejectIfDisallowedOrigin(request);
    if (blocked) return blocked;

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return jsonWithGameHeaders(request, {
        authenticated: false,
        localPlay: true,
        message: "未登入可本地試玩；存檔同步、上榜與購買需登入。",
        defaultState: createDefaultGameState(),
        serverTime: new Date().toISOString(),
      });
    }

    const profile = await ensureGameProfile({
      userId: user.id,
      displayName:
        (user.user_metadata?.shop_name as string | undefined) ||
        user.email?.split("@")[0] ||
        null,
    });

    return jsonWithGameHeaders(request, {
      authenticated: true,
      userId: user.id,
      profile,
      serverTime: new Date().toISOString(),
      authority: {
        sourceOfTruth: "supabase.game_profiles",
        progressionWrites: "api/rebirth-game/action",
        mergeGuest: "api/rebirth-game/merge",
        profilePut: "display_name_only",
        clientNumericWrites: false,
      },
    });
  } catch (error) {
    const classified = classifyGameError(error);
    console.error("[rebirth-game/profile GET]", classified.code, error);
    return jsonWithGameHeaders(
      request,
      {
        error: classified.message,
        code: classified.code,
        detail: classified.detail,
      },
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
      "profile_write",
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
        action: "profile_tamper_rejected",
        meta: { keys: tampered },
      });
      return jsonWithGameHeaders(
        request,
        {
          error:
            "進度欄位不可透過 profile PUT 寫入，請改呼叫 /api/rebirth-game/action 或 /merge",
          code: "USE_ACTION_API",
          keys: tampered,
        },
        { status: 400 }
      );
    }

    const parsed = renameSchema.safeParse(json);
    if (!parsed.success) {
      return jsonWithGameHeaders(
        request,
        { error: "僅支援更新 display_name", code: "BAD_PAYLOAD" },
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
      return jsonWithGameHeaders(
        request,
        { error: error.message },
        { status: 500 }
      );
    }

    return jsonWithGameHeaders(request, {
      authenticated: true,
      userId: user.id,
      profile: mapGameProfileRow(data as Record<string, unknown>),
      serverTime: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[rebirth-game/profile PUT]", error);
    return jsonWithGameHeaders(
      request,
      { error: "無法更新顯示名稱" },
      { status: 500 }
    );
  }
}
