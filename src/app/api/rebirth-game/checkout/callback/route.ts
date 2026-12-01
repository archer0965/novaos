/**
 * 綠界付款 Webhook（永久路徑）。
 * 等同用戶文件中的 payment webhook：必須 CheckMacValue、金額／SKU 後端核對、交易冪等。
 * 此端點來自綠界伺服器，不做瀏覽器 Origin 白名單（避免誤殺回呼）。
 */
import { NextResponse } from "next/server";
import { verifyCheckMacValueAuto } from "@/lib/ecpay";
import {
  applyPurchaseFulfillment,
  claimRebirthGameTrade,
  ensureGameProfile,
  parseRebirthGameOrderField,
  releaseRebirthGameTradeClaim,
  resolveSkuAmount,
  updateGameProfileAfterFulfillment,
} from "@/lib/rebirth-game";
import { logSecurityAnomaly } from "@/lib/rebirth-game/security";
import { reportTelemetry } from "@/lib/telemetry";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function parseBody(request: Request): Promise<Record<string, string>> {
  const contentType = request.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    const json = await request.json();
    return Object.fromEntries(
      Object.entries(json).map(([k, v]) => [k, String(v ?? "")])
    );
  }

  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    const params: Record<string, string> = {};
    form.forEach((value, key) => {
      params[key] = String(value);
    });
    return params;
  }

  const rawText = await request.text();
  const search = new URLSearchParams(rawText);
  const params: Record<string, string> = {};
  search.forEach((value, key) => {
    params[key] = value;
  });
  return params;
}

export async function POST(request: Request) {
  try {
    const params = await parseBody(request);

    if (!verifyCheckMacValueAuto(params)) {
      console.error("[rebirth-game/ecpay/callback] CheckMacValue mismatch");
      await logSecurityAnomaly({
        userId: null,
        action: "ecpay_mac_mismatch",
        meta: {
          tradeNo: (params.MerchantTradeNo || "").trim() || null,
        },
      });
      await reportTelemetry({
        source: "api/rebirth-game/checkout/callback",
        kind: "payment_failure",
        severity: "error",
        message: "CheckMacValue mismatch",
        product: "hub",
      });
      return new NextResponse("0|CheckMacValueError", {
        status: 400,
        headers: {
          "X-Frame-Options": "SAMEORIGIN",
          "Cache-Control": "no-store",
        },
      });
    }

    const rtnCode = params.RtnCode;
    const userId = (params.CustomField1 || "").trim();
    const tradeNo = (params.MerchantTradeNo || "").trim();
    const order = parseRebirthGameOrderField(params.CustomField2 || "");
    const paidAmount = Math.round(
      Number(params.TradeAmt || params.TotalAmount || 0)
    );

    if (rtnCode !== "1") {
      console.warn(
        "[rebirth-game/ecpay/callback] payment not success",
        rtnCode,
        tradeNo
      );
      return new NextResponse("1|OK", { status: 200 });
    }

    const userIdOk =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        userId
      );
    if (!userId || !userIdOk || !order) {
      console.error(
        "[rebirth-game/ecpay/callback] missing user or order meta",
        userId,
        params.CustomField2
      );
      return new NextResponse("0|MissingOrderMeta", { status: 400 });
    }

    const expectedAmount = resolveSkuAmount(order.sku, order.amount);
    if (!(paidAmount > 0) || paidAmount !== expectedAmount) {
      console.error(
        "[rebirth-game/ecpay/callback] amount mismatch",
        paidAmount,
        expectedAmount,
        tradeNo
      );
      await logSecurityAnomaly({
        userId: userIdOk ? userId : null,
        action: "ecpay_amount_mismatch",
        meta: { paidAmount, expectedAmount, tradeNo, sku: order.sku },
      });
      return new NextResponse("0|AmountMismatch", { status: 400 });
    }

    let claimed = false;
    if (tradeNo) {
      const claim = await claimRebirthGameTrade({
        merchantTradeNo: tradeNo,
        userId,
        planField: params.CustomField2 || "",
        rtnCode,
      });
      if (claim === "duplicate") {
        console.info(
          "[rebirth-game/ecpay/callback] duplicate trade ignored",
          tradeNo
        );
        return new NextResponse("1|OK", {
          status: 200,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      }
      claimed = true;
    }

    try {
      const profile = await ensureGameProfile({ userId });
      const fulfilled = applyPurchaseFulfillment({
        sku: order.sku,
        profile: {
          game_state: profile.game_state,
          talent_levels: profile.talent_levels,
          prestige_points: profile.prestige_points,
          ad_free_expires_at: profile.ad_free_expires_at,
          season_pass_active: profile.season_pass_active,
        },
      });

      await updateGameProfileAfterFulfillment({
        userId,
        game_state: fulfilled.game_state,
        ad_free_expires_at: fulfilled.ad_free_expires_at,
        season_pass_active: fulfilled.season_pass_active,
        wealth_score: fulfilled.wealth_score,
        ghost_score: fulfilled.ghost_score,
        beast_score: fulfilled.beast_score,
        total_score: fulfilled.total_score,
      });

      await reportTelemetry({
        source: "api/rebirth-game/checkout/callback",
        kind: "payment_success",
        severity: "info",
        message: `rebirth_game_ok ${order.sku}`,
        product: "hub",
        userId,
        meta: { tradeNo, sku: order.sku, granted: fulfilled.granted },
      });
    } catch (fulfillError) {
      const message =
        fulfillError instanceof Error
          ? fulfillError.message
          : "fulfill_failed";
      // 每日限購已發過貨：保留冪等鎖定並 ack，避免綠界重送／第二筆訂單無限重試灌貨
      if (
        order.sku === "daily_pack" &&
        /限購|已購買/.test(message)
      ) {
        console.warn(
          "[rebirth-game/ecpay/callback] daily_pack already granted; ack without release",
          tradeNo
        );
        await reportTelemetry({
          source: "api/rebirth-game/checkout/callback",
          kind: "payment_failure",
          severity: "warn",
          message: `daily_pack_already_granted ${message}`,
          product: "hub",
          userId,
          meta: { tradeNo, sku: order.sku },
        });
        return new NextResponse("1|OK", {
          status: 200,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      }
      if (claimed && tradeNo) {
        await releaseRebirthGameTradeClaim(tradeNo).catch(() => {});
      }
      console.error("[rebirth-game/ecpay/callback] fulfill failed", fulfillError);
      await reportTelemetry({
        source: "api/rebirth-game/checkout/callback",
        kind: "payment_failure",
        severity: "error",
        message,
        product: "hub",
        userId,
        meta: { tradeNo, sku: order.sku },
      });
      return new NextResponse("0|FulfillFailed", { status: 500 });
    }

    return new NextResponse("1|OK", {
      status: 200,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  } catch (error) {
    console.error("[rebirth-game/ecpay/callback]", error);
    return new NextResponse("0|ServerError", { status: 500 });
  }
}
