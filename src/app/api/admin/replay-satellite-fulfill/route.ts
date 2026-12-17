import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/admin";
import {
  resolveSatelliteSku,
  isSatelliteProductId,
} from "@/lib/satellite-billing";
import { fulfillSatellitePurchase } from "@/lib/satellite-fulfill";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Platform-admin tool: re-run satellite fulfill after a successful ECPay
 * when the product site was unreachable, or to fix a stuck test payment.
 *
 * Body: { product, plan, userId?, email?, tradeNo?, storeId? }
 */
export async function POST(req: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email || !isAdminEmail(user.email)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    product?: string;
    plan?: string;
    userId?: string;
    email?: string;
    tradeNo?: string;
    storeId?: string;
    externalUserId?: string;
  };

  const product = (body.product || "").trim().toLowerCase();
  const plan = (body.plan || "").trim().toLowerCase();
  if (!isSatelliteProductId(product) || !plan) {
    return NextResponse.json(
      { error: "product and plan required" },
      { status: 400 },
    );
  }
  const sku = resolveSatelliteSku(product, plan);
  if (!sku) {
    return NextResponse.json({ error: "unknown sku" }, { status: 400 });
  }

  let userId = (body.userId || "").trim();
  const email = (body.email || "").trim().toLowerCase();
  if (!userId && email) {
    const admin = createAdminClient();
    const { data } = await admin
      .from("profiles")
      .select("id")
      .eq("email", email)
      .maybeSingle();
    userId = data?.id || "";
  }
  const externalUserId = (body.externalUserId || "").trim();
  if (product === "agua") {
    if (!externalUserId) {
      return NextResponse.json({ error: "externalUserId required" }, { status: 400 });
    }
  } else if (!userId) {
    return NextResponse.json(
      { error: "userId or email required" },
      { status: 400 },
    );
  }

  const result = await fulfillSatellitePurchase({
    sku,
    userId: product === "agua" ? externalUserId : userId,
    tradeNo: body.tradeNo || `replay-${Date.now()}`,
    storeId: body.storeId || null,
    externalUserId: product === "agua" ? externalUserId : null,
    paidAt: new Date().toISOString(),
  });

  return NextResponse.json({
    ok: result.ok,
    status: result.status,
    body: result.body,
    target: result.target,
    userId,
    sku: { product: sku.product, plan: sku.plan, label: sku.label },
  });
}
