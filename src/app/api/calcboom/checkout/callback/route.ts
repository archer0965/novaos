import { NextResponse } from "next/server";
import { verifyCheckMacValueAuto } from "@/lib/payment";
import {
  CALCBOOM_UNLOCK_PRICE,
  CALCBOOM_UNLOCK_SKU,
  claimCalcboomTrade,
  grantCalcboomUnlock,
  parseCalcboomOrderField,
  releaseCalcboomTradeClaim,
} from "@/lib/calcboom";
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
      console.error("[calcboom/ecpay/callback] CheckMacValue mismatch");
      await reportTelemetry({
        source: "api/calcboom/checkout/callback",
        kind: "payment_failure",
        severity: "error",
        message: "CheckMacValue mismatch",
        product: "hub",
      });
      return new NextResponse("0|CheckMacValueError", { status: 400 });
    }

    const rtnCode = params.RtnCode;
    const userId = (params.CustomField1 || "").trim();
    const tradeNo = (params.MerchantTradeNo || "").trim();
    const order = parseCalcboomOrderField(params.CustomField2 || "");
    const paidAmount = Math.round(
      Number(params.TradeAmt || params.TotalAmount || 0)
    );

    if (rtnCode !== "1") {
      return new NextResponse("1|OK", { status: 200 });
    }

    const userIdOk =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        userId
      );

    if (!userId || !userIdOk || !order) {
      return new NextResponse("0|MissingOrderMeta", { status: 400 });
    }

    if (
      order.sku !== CALCBOOM_UNLOCK_SKU ||
      paidAmount !== CALCBOOM_UNLOCK_PRICE ||
      order.amount !== CALCBOOM_UNLOCK_PRICE
    ) {
      console.error("[calcboom/ecpay/callback] amount/sku mismatch", {
        paidAmount,
        order,
      });
      return new NextResponse("0|AmountMismatch", { status: 400 });
    }

    let claimed = false;
    if (tradeNo) {
      const claim = await claimCalcboomTrade({
        merchantTradeNo: tradeNo,
        userId,
        orderField: params.CustomField2 || "",
        rtnCode,
      });
      if (claim === "duplicate") {
        return new NextResponse("1|OK", {
          status: 200,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      }
      claimed = true;
    }

    try {
      await grantCalcboomUnlock({
        userId,
        merchantTradeNo: tradeNo,
        amount: paidAmount,
        sku: order.sku,
      });

      await reportTelemetry({
        source: "api/calcboom/checkout/callback",
        kind: "payment_success",
        severity: "info",
        message: "calcboom_unlock_ok",
        product: "hub",
        userId,
        meta: { tradeNo, sku: order.sku },
      });
    } catch (fulfillError) {
      if (claimed && tradeNo) {
        await releaseCalcboomTradeClaim(tradeNo).catch(() => {});
      }
      console.error("[calcboom/ecpay/callback] fulfill failed", fulfillError);
      await reportTelemetry({
        source: "api/calcboom/checkout/callback",
        kind: "payment_failure",
        severity: "error",
        message:
          fulfillError instanceof Error
            ? fulfillError.message
            : "fulfill_failed",
        product: "hub",
        userId,
        meta: { tradeNo },
      });
      return new NextResponse("0|FulfillFailed", { status: 500 });
    }

    return new NextResponse("1|OK", {
      status: 200,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  } catch (error) {
    console.error("[calcboom/ecpay/callback]", error);
    return new NextResponse("0|ServerError", { status: 500 });
  }
}
