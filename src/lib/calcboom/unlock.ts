import { createAdminClient } from "@/lib/supabase/admin";
import {
  CALCBOOM_APP_CODE,
  CALCBOOM_UNLOCK_PRICE,
  CALCBOOM_UNLOCK_SKU,
} from "@/lib/calcboom/constants";

export type CalcboomUnlockRow = {
  user_id: string;
  unlocked_at: string;
  merchant_trade_no: string | null;
  sku: string;
  amount: number;
};

export async function hasCalcboomUnlock(userId: string): Promise<boolean> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("calcboom_unlocks")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    // Table may not exist yet in local/dev — treat as locked
    console.warn("[calcboom] unlock lookup failed", error.message);
    return false;
  }
  return Boolean(data?.user_id);
}

export async function grantCalcboomUnlock(input: {
  userId: string;
  merchantTradeNo: string;
  amount: number;
  sku?: string;
}): Promise<void> {
  const admin = createAdminClient();
  const sku = input.sku || CALCBOOM_UNLOCK_SKU;
  const amount = Math.round(input.amount);

  const { error: unlockError } = await admin.from("calcboom_unlocks").upsert(
    {
      user_id: input.userId,
      merchant_trade_no: input.merchantTradeNo,
      sku,
      amount,
      unlocked_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );
  if (unlockError) throw unlockError;

  const { error: orderError } = await admin
    .from("nova_orders")
    .update({
      status: "paid",
      paid_at: new Date().toISOString(),
    })
    .eq("merchant_trade_no", input.merchantTradeNo)
    .eq("app_code", CALCBOOM_APP_CODE);

  if (orderError) {
    console.warn("[calcboom] nova_orders update failed", orderError.message);
  }
}

export async function claimCalcboomTrade(input: {
  merchantTradeNo: string;
  userId: string;
  orderField: string;
  rtnCode: string;
}): Promise<"ok" | "duplicate"> {
  const admin = createAdminClient();
  const { error } = await admin.from("ecpay_processed_trades").insert({
    merchant_trade_no: input.merchantTradeNo,
    seller_id: input.userId,
    rtn_code: input.rtnCode,
    plan_field: input.orderField,
  });

  if (error) {
    if (error.code === "23505") return "duplicate";
    throw error;
  }
  return "ok";
}

export async function releaseCalcboomTradeClaim(
  merchantTradeNo: string
): Promise<void> {
  const admin = createAdminClient();
  await admin
    .from("ecpay_processed_trades")
    .delete()
    .eq("merchant_trade_no", merchantTradeNo);
}

export async function insertPendingNovaOrder(input: {
  userId: string;
  merchantTradeNo: string;
  amount: number;
  sku: string;
  meta?: Record<string, unknown>;
}): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin.from("nova_orders").upsert(
    {
      user_id: input.userId,
      app_code: CALCBOOM_APP_CODE,
      merchant_trade_no: input.merchantTradeNo,
      amount: Math.round(input.amount) || CALCBOOM_UNLOCK_PRICE,
      status: "pending",
      sku: input.sku,
      meta: input.meta || {},
    },
    { onConflict: "merchant_trade_no" }
  );
  if (error) {
    console.warn("[calcboom] pending order insert failed", error.message);
  }
}
