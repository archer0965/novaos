import {
  buildAutoSubmitHtml,
  buildCheckoutParams,
  checkEcpayGatewayHealth,
} from "@/lib/ecpay";
import {
  encodeRebirthGameOrderField,
  isRebirthGameSku,
  REBIRTH_GAME_API_PREFIX,
  REBIRTH_GAME_MODULE,
  REBIRTH_GAME_PERMANENT_PATH,
  rebirthGameLoginPath,
  resolveSkuAmount,
  skuDisplayName,
  ensureGameProfile,
} from "@/lib/rebirth-game";
import { checkDailyPackEligibility } from "@/lib/rebirth-game/server-authority";
import {
  clientIpFromRequest,
  consumeRateLimit,
  jsonWithGameHeaders,
  rateLimitResponse,
  rejectIfDisallowedOrigin,
} from "@/lib/rebirth-game/security";
import { getSiteUrl } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * 金額／SKU 由後端目錄決定。
 * - 固定價 SKU：忽略／拒絕客戶端自訂 amount
 * - daily_pack：僅允許 30–60（後端 clamp）
 */
const bodySchema = z
  .object({
    sku: z.enum(["ad_free_monthly", "season_pass", "daily_pack"]),
    amount: z.number().int().min(30).max(60).optional(),
    module: z.literal(REBIRTH_GAME_MODULE).optional(),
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
          error: "請先登入拓新雲端帳號後再購買遊戲商品。",
          code: "AUTH_REQUIRED",
          loginPath: rebirthGameLoginPath(),
        },
        { status: 401 }
      );
    }

    const rate = consumeRateLimit(
      "checkout",
      `${user.id}:${clientIpFromRequest(request)}`
    );
    if (!rate.ok) {
      return rateLimitResponse(request, rate.retryAfterSec);
    }

    const gateway = await checkEcpayGatewayHealth();
    if (!gateway.ok) {
      return jsonWithGameHeaders(
        request,
        {
          error: gateway.message,
          code: gateway.code || "ECPAY_GATEWAY",
          gateway,
        },
        { status: 503 }
      );
    }

    const json = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success || !isRebirthGameSku(parsed.data.sku)) {
      return jsonWithGameHeaders(
        request,
        { error: "請選擇有效的遊戲商品（sku）", code: "BAD_SKU" },
        { status: 400 }
      );
    }

    const sku = parsed.data.sku;
    // 固定價商品：禁止客戶端帶 amount 試圖改價
    if (sku !== "daily_pack" && parsed.data.amount != null) {
      return jsonWithGameHeaders(
        request,
        {
          error: "此商品金額由伺服器決定，不可自訂",
          code: "AMOUNT_LOCKED",
        },
        { status: 400 }
      );
    }

    const amount = resolveSkuAmount(
      sku,
      sku === "daily_pack" ? parsed.data.amount : undefined
    );

    const profile = await ensureGameProfile({
      userId: user.id,
      displayName:
        (user.user_metadata?.shop_name as string | undefined) ||
        user.email?.split("@")[0] ||
        null,
    });

    if (sku === "daily_pack") {
      const eligibility = checkDailyPackEligibility(profile);
      if (!eligibility.ok) {
        return jsonWithGameHeaders(
          request,
          {
            error: eligibility.reason || "今日每日限購包已達上限",
            code: "DAILY_LIMIT",
            purchases: eligibility.purchases,
            limit: eligibility.limit,
          },
          { status: 429 }
        );
      }
    }

    const baseUrl = getSiteUrl();
    const stamp = Date.now().toString(36).toUpperCase();
    const uid = user.id.replace(/-/g, "").slice(0, 8).toUpperCase();
    const merchantTradeNo = `RBG${uid}${stamp}`.slice(0, 20);
    const name = skuDisplayName(sku);
    const orderField = encodeRebirthGameOrderField(sku, amount);

    const { paymentUrl, params } = buildCheckoutParams({
      merchantTradeNo,
      totalAmount: amount,
      tradeDesc: `NovaOS 重生短劇 ${name}`,
      itemName: `NovaOS Rebirth ${name} x1`,
      returnURL: `${baseUrl}${REBIRTH_GAME_API_PREFIX}/checkout/callback`,
      clientBackURL: `${baseUrl}${REBIRTH_GAME_PERMANENT_PATH}?paid=pending&sku=${sku}`,
      customField1: user.id,
      customField2: orderField,
    });

    const html = buildAutoSubmitHtml(paymentUrl, params);
    return new Response(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Frame-Options": "SAMEORIGIN",
        "X-Content-Type-Options": "nosniff",
        "Cross-Origin-Resource-Policy": "same-origin",
        "X-NovaOS-Quote": JSON.stringify({
          module: REBIRTH_GAME_MODULE,
          sku,
          amount,
        }),
      },
    });
  } catch (error) {
    console.error("[rebirth-game/checkout]", error);
    return jsonWithGameHeaders(
      request,
      { error: "無法建立綠界付款訂單，請確認金流設定", code: "CHECKOUT_FAILED" },
      { status: 500 }
    );
  }
}
