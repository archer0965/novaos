/**
 * Hub ECPay checkout for satellite products (拓班／學務寶／拓房／商譽寶).
 * Satellites redirect here so they do not need their own ECPAY_* keys.
 */
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  buildAutoSubmitHtml,
  buildCheckoutParams,
  checkEcpayGatewayHealth,
} from "@/lib/ecpay";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdminEmail } from "@/lib/admin";
import { getSiteUrl } from "@/lib/site";
import { isTrustedReturnOrigin } from "@/lib/trusted-returns";
import {
  defaultPlanForProduct,
  encodeSatellitePlanField,
  isSatelliteProductId,
  resolveSatelliteSku,
} from "@/lib/satellite-billing";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function sanitizeClientBack(raw: string | null | undefined, fallback: string) {
  if (!raw) return fallback;
  try {
    const u = new URL(raw);
    if (!isTrustedReturnOrigin(u.origin)) return fallback;
    return `${u.origin}${u.pathname}${u.search}${u.hash}`;
  } catch {
    if (raw.startsWith("/") && !raw.startsWith("//")) {
      return `${getSiteUrl()}${raw}`;
    }
    return fallback;
  }
}

export async function POST(request: Request) {
  try {
    const supabase = createClient();
    let { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      const apiKey = process.env.NOVAOS_API_KEY?.trim();
      const auth = request.headers.get("authorization") ?? "";
      const bearer = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
      if (bearer && apiKey && bearer === apiKey) {
        const peek = await request.clone().json().catch(() => ({}));
        const email = String(peek.email ?? peek.userId ?? "").trim().toLowerCase();
        if (email.includes("@")) {
          const admin = createAdminClient();
          const { data: profile } = await admin.from("profiles").select("id,email").eq("email", email).maybeSingle();
          if (profile) user = { id: profile.id, email: profile.email } as unknown as typeof user;
        }
      } else if (bearer) {
        // Satellite already logged in: reuse the NovaOS access token, no second hub login.
        const { data } = await supabase.auth.getUser(bearer);
        if (data.user) user = data.user;
      }
    }
    if (!user) {
      return NextResponse.json(
        { error: "請先登入拓新雲端帳號", code: "AUTH_REQUIRED" },
        { status: 401 }
      );
    }

    if (isAdminEmail(user.email)) {
      return NextResponse.json(
        {
          error: "您的方案已包含全部功能。",
          code: "ADMIN_UNLOCKED",
        },
        { status: 409 }
      );
    }

    const gateway = await checkEcpayGatewayHealth();
    if (!gateway.ok) {
      return NextResponse.json(
        {
          error: gateway.message,
          code: gateway.code || "ECPAY_GATEWAY",
        },
        { status: 503 }
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      product?: string;
      plan?: string;
      returnUrl?: string;
    };
    const productRaw = (body.product || "").trim().toLowerCase();
    if (!isSatelliteProductId(productRaw)) {
      return NextResponse.json(
        { error: "無效的產品", code: "BAD_PRODUCT" },
        { status: 400 }
      );
    }
    const planRaw = (body.plan || defaultPlanForProduct(productRaw)).trim();
    const sku = resolveSatelliteSku(productRaw, planRaw);
    if (!sku) {
      return NextResponse.json(
        { error: "無效的方案", code: "BAD_PLAN" },
        { status: 400 }
      );
    }

    const stamp = Date.now().toString(36).toUpperCase();
    const uid = user.id.replace(/-/g, "").slice(0, 8).toUpperCase();
    const prefix =
      sku.product === "novashift"
        ? "NS"
        : sku.product === "xuewubao"
          ? "XW"
          : sku.product === "tuofang"
            ? "TF"
            : "NV";
    const merchantTradeNo = `${prefix}${uid}${stamp}`.slice(0, 20);
    const baseUrl = getSiteUrl();
    const clientBackURL = sanitizeClientBack(body.returnUrl, sku.clientBackUrl);

    const { paymentUrl, params } = buildCheckoutParams({
      merchantTradeNo,
      totalAmount: sku.amount,
      tradeDesc: sku.tradeDesc,
      itemName: sku.itemName,
      returnURL: `${baseUrl}/api/checkout/callback`,
      clientBackURL,
      customField1: user.id,
      customField2: encodeSatellitePlanField(sku),
    });

    const html = buildAutoSubmitHtml(paymentUrl, params);
    return new NextResponse(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "X-NovaOS-Quote": JSON.stringify({
          product: sku.product,
          plan: sku.plan,
          amount: sku.amount,
        }),
      },
    });
  } catch (error) {
    console.error("[api/satellite-checkout]", error);
    return NextResponse.json(
      { error: "無法建立綠界付款訂單", code: "CHECKOUT_FAILED" },
      { status: 503 }
    );
  }
}
