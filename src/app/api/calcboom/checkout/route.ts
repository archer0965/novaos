/**
 * CalcBoom 結帳 — 統一委派 `@/lib/payment` + `/api/ecpay/create` 同源邏輯。
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import { assertEcpayReady, createEcpayCheckout } from "@/lib/payment";
import {
  CALCBOOM_API_PREFIX,
  CALCBOOM_APP_CODE,
  CALCBOOM_BASE_PATH,
  CALCBOOM_UNLOCK_PRICE,
  CALCBOOM_UNLOCK_SKU,
  encodeCalcboomOrderField,
  hasCalcboomUnlock,
  insertPendingNovaOrder,
  sanitizeCalcboomReturnPath,
} from "@/lib/calcboom";
import { createClient } from "@/lib/supabase/server";

function stripPaidParam(path: string): string {
  try {
    const url = new URL(path, "https://paycheck.com.de");
    url.searchParams.delete("paid");
    const qs = url.searchParams.toString();
    return qs ? `${url.pathname}?${qs}` : url.pathname;
  } catch {
    return CALCBOOM_BASE_PATH;
  }
}

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bodySchema = z
  .object({
    app_code: z.literal(CALCBOOM_APP_CODE).optional(),
    sku: z.literal(CALCBOOM_UNLOCK_SKU).optional(),
    /** 帶回計算狀態的相對路徑，例如 /calcboom?k=shopping&price=... */
    return_path: z.string().max(800).optional(),
  })
  .strict();

export async function POST(request: Request) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const json = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "無效的結帳參數", code: "BAD_BODY" },
        { status: 400 }
      );
    }

    const clientBackPath = sanitizeCalcboomReturnPath(parsed.data.return_path);

    if (!user) {
      return NextResponse.json(
        {
          error: "請先登入拓新雲端帳號後再解鎖。",
          code: "AUTH_REQUIRED",
          loginPath: `/login?next=${encodeURIComponent(
            stripPaidParam(clientBackPath)
          )}`,
        },
        { status: 401 }
      );
    }

    if (await hasCalcboomUnlock(user.id)) {
      return NextResponse.json(
        { error: "你已解鎖 CalcBoom 完整版", code: "ALREADY_UNLOCKED" },
        { status: 409 }
      );
    }

    await assertEcpayReady();

    const sku = CALCBOOM_UNLOCK_SKU;
    const amount = CALCBOOM_UNLOCK_PRICE;
    const stamp = Date.now().toString(36).toUpperCase();
    const uid = user.id.replace(/-/g, "").slice(0, 8).toUpperCase();
    const merchantTradeNo = `CBC${uid}${stamp}`.slice(0, 20);
    const orderField = encodeCalcboomOrderField(sku, amount);

    await insertPendingNovaOrder({
      userId: user.id,
      merchantTradeNo,
      amount,
      sku,
      meta: { source: "api/calcboom/checkout", return_path: clientBackPath },
    });

    const checkout = createEcpayCheckout({
      appCode: CALCBOOM_APP_CODE,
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
          app_code: CALCBOOM_APP_CODE,
          sku,
          amount,
        }),
      },
    });
  } catch (error) {
    console.error("[calcboom/checkout]", error);
    return NextResponse.json(
      { error: "無法建立綠界付款訂單，請確認金流設定", code: "CHECKOUT_FAILED" },
      { status: 500 }
    );
  }
}
