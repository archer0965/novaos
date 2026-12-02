/**
 * NovaOS 統一綠界建單入口。
 * 模組應帶 app_code 呼叫此端點（或直接使用 `@/lib/payment`），禁止另建金流。
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  assertEcpayReady,
  createEcpayCheckout,
  type NovaPaymentAppCode,
} from "@/lib/payment";
import {
  CALCBOOM_API_PREFIX,
  CALCBOOM_APP_CODE,
  CALCBOOM_UNLOCK_PRICE,
  CALCBOOM_UNLOCK_SKU,
  encodeCalcboomOrderField,
  insertPendingNovaOrder,
  sanitizeCalcboomReturnPath,
} from "@/lib/calcboom";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bodySchema = z.object({
  app_code: z.enum(["calcboom"]),
  sku: z.string().min(1).max(64).optional(),
  return_path: z.string().max(800).optional(),
});

function tradeNoFor(appCode: NovaPaymentAppCode, userId: string): string {
  const stamp = Date.now().toString(36).toUpperCase();
  const uid = userId.replace(/-/g, "").slice(0, 8).toUpperCase();
  const prefix = appCode === "calcboom" ? "CBC" : "NVO";
  return `${prefix}${uid}${stamp}`.slice(0, 20);
}

export async function POST(request: Request) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "請先登入拓新雲端帳號", code: "AUTH_REQUIRED" },
        { status: 401 }
      );
    }

    const json = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "無效的 app_code", code: "BAD_APP" },
        { status: 400 }
      );
    }

    const appCode = parsed.data.app_code;
    if (appCode !== CALCBOOM_APP_CODE) {
      return NextResponse.json(
        { error: "此端點目前僅開放 calcboom", code: "UNSUPPORTED_APP" },
        { status: 400 }
      );
    }

    await assertEcpayReady();

    const sku = parsed.data.sku || CALCBOOM_UNLOCK_SKU;
    const amount = CALCBOOM_UNLOCK_PRICE;
    const merchantTradeNo = tradeNoFor(appCode, user.id);
    const orderField = encodeCalcboomOrderField(sku, amount);
    const clientBackPath = sanitizeCalcboomReturnPath(parsed.data.return_path);

    await insertPendingNovaOrder({
      userId: user.id,
      merchantTradeNo,
      amount,
      sku,
      meta: { source: "api/ecpay/create", return_path: clientBackPath },
    });

    const checkout = createEcpayCheckout({
      appCode,
      userId: user.id,
      amount,
      merchantTradeNo,
      tradeDesc: "NovaOS CalcBoom 完整解鎖",
      itemName: "CalcBoom 算爆它 完整解鎖 x1",
      returnPath: `${CALCBOOM_API_PREFIX}/checkout/callback`,
      clientBackPath,
      orderField,
    });

    return new Response(checkout.html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Frame-Options": "SAMEORIGIN",
        "X-Content-Type-Options": "nosniff",
        "X-NovaOS-Quote": JSON.stringify({
          app_code: appCode,
          sku,
          amount,
        }),
      },
    });
  } catch (error) {
    console.error("[api/ecpay/create]", error);
    const message =
      error instanceof Error ? error.message : "無法建立綠界付款訂單";
    const code =
      error instanceof Error && "code" in error
        ? String((error as { code?: string }).code || "CHECKOUT_FAILED")
        : "CHECKOUT_FAILED";
    return NextResponse.json({ error: message, code }, { status: 503 });
  }
}
