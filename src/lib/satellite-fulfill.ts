/**
 * After hub ECPay succeeds for a satellite SKU, notify the product site (or
 * apply hub-side unlock) so entitlements actually change — not just telemetry.
 */
import type { SatelliteSku } from "@/lib/satellite-billing";
import { activateNovaShieldProForOwner } from "@/lib/novashield/db";
import { createAdminClient } from "@/lib/supabase/admin";

const TUOFANG_SITE_URL =
  process.env.NEXT_PUBLIC_TUOFANG_URL?.replace(/\/$/, "") ||
  "https://tuofang-tour.vercel.app";

const NOVASHIFT_SITE_URL =
  process.env.NEXT_PUBLIC_NOVASHIFT_URL?.replace(/\/$/, "") ||
  "https://nova-shift-ten.vercel.app";

const XUEWUBAO_SITE_URL =
  process.env.NEXT_PUBLIC_XUEWUBAO_URL?.replace(/\/$/, "") ||
  "https://xuewubao.vercel.app";

const AGUA_SITE_URL =
  process.env.NEXT_PUBLIC_AGUA_URL?.replace(/\/$/, "") ||
  "https://agua-weld.vercel.app";

function fulfillSecret(): string {
  return (
    process.env.NOVAOS_FULFILL_SECRET?.trim() ||
    process.env.CREDITS_FULFILL_SECRET?.trim() ||
    process.env.NOVAOS_API_KEY?.trim() ||
    ""
  );
}

async function postFulfill(
  url: string,
  payload: Record<string, unknown>,
): Promise<{ ok: boolean; status: number; body: string }> {
  const secret = fulfillSecret();
  if (!secret) {
    console.error("[satellite-fulfill] missing NOVAOS_FULFILL_SECRET / CREDITS_FULFILL_SECRET");
    return { ok: false, status: 503, body: "NO_FULFILL_SECRET" };
  }
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${secret}`,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000),
    });
    const text = await res.text();
    if (!res.ok) {
      console.error("[satellite-fulfill] failed", url, res.status, text.slice(0, 400));
    }
    return { ok: res.ok, status: res.status, body: text.slice(0, 800) };
  } catch (error) {
    console.error("[satellite-fulfill] network", url, error);
    return {
      ok: false,
      status: 0,
      body: error instanceof Error ? error.message : "network_error",
    };
  }
}

/** Persist a lightweight hub-side marker so satellites can resolve paid state via /api/subscription. */
async function markHubSatelliteEntitlement(input: {
  userId: string;
  product: string;
  plan: string;
  months: number;
}): Promise<void> {
  try {
    const admin = createAdminClient();
    const { data: profile } = await admin
      .from("profiles")
      .select("id, active_modules, expires_at")
      .eq("id", input.userId)
      .maybeSingle();
    if (!profile?.id) return;

    const marker = `${input.product}:${input.plan}`;
    const modules = Array.isArray(profile.active_modules)
      ? (profile.active_modules as string[])
      : [];
    const nextModules = Array.from(
      new Set([...modules.filter((m) => !String(m).startsWith(`${input.product}:`)), marker]),
    );

    const now = Date.now();
    const currentExp = profile.expires_at
      ? new Date(profile.expires_at).getTime()
      : NaN;
    const base = Number.isFinite(currentExp) && currentExp > now ? currentExp : now;
    const expires = new Date(base);
    expires.setUTCMonth(expires.getUTCMonth() + Math.max(1, input.months || 1));

    await admin
      .from("profiles")
      .update({
        active_modules: nextModules,
        // Keep hub plan_type free/starter unless already paid; satellites read modules.
        expires_at: expires.toISOString(),
      })
      .eq("id", input.userId);
  } catch (error) {
    console.error("[satellite-fulfill] hub marker failed", error);
  }
}

export async function fulfillSatellitePurchase(input: {
  sku: SatelliteSku;
  userId: string;
  tradeNo: string;
  storeId?: string | null;
  externalUserId?: string | null;
  paidAt?: string | null;
}): Promise<{ ok: boolean; status: number; body: string; target: string }> {
  const { sku, userId, tradeNo } = input;

  if (sku.product === "agua") {
    const secret = process.env.AGUA_FULFILL_SECRET?.trim() || "";
    if (!secret) {
      console.error("[satellite-fulfill] fulfill_failed missing AGUA_FULFILL_SECRET");
      return { ok: false, status: 503, body: "NO_AGUA_FULFILL_SECRET", target: "agua" };
    }
    const externalUserId = (input.externalUserId || "").trim();
    if (!externalUserId) {
      console.error("[satellite-fulfill] fulfill_failed missing externalUserId", tradeNo);
      return { ok: false, status: 400, body: "missing_external_user", target: "agua" };
    }
    try {
      const res = await fetch(`${AGUA_SITE_URL}/api/billing/fulfill`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${secret}`,
        },
        body: JSON.stringify({
          externalUserId,
          module: "agua",
          plan: "pro",
          months: 1,
          orderId: tradeNo,
          paidAt: input.paidAt || new Date().toISOString(),
        }),
        signal: AbortSignal.timeout(15000),
      });
      const text = await res.text();
      if (!res.ok) {
        console.error("[satellite-fulfill] failed", `${AGUA_SITE_URL}/api/billing/fulfill`, res.status, text.slice(0, 400));
      }
      return { ok: res.ok, status: res.status, body: text.slice(0, 800), target: "agua" };
    } catch (error) {
      console.error("[satellite-fulfill] network", `${AGUA_SITE_URL}/api/billing/fulfill`, error);
      return {
        ok: false,
        status: 0,
        body: error instanceof Error ? error.message : "network_error",
        target: "agua",
      };
    }
  }

  if (sku.product === "novashield") {
    try {
      const expires = new Date();
      expires.setUTCMonth(expires.getUTCMonth() + Math.max(1, sku.months || 1));
      await activateNovaShieldProForOwner({
        userId,
        expiresAt: expires.toISOString(),
        cycle: sku.months >= 12 ? "yearly" : "monthly",
      });
      return { ok: true, status: 200, body: "novashield_ok", target: "novashield" };
    } catch (error) {
      console.error("[satellite-fulfill] novashield", error);
      return {
        ok: false,
        status: 500,
        body: error instanceof Error ? error.message : "novashield_error",
        target: "novashield",
      };
    }
  }

  if (sku.product === "tuofang") {
    const result = await postFulfill(`${TUOFANG_SITE_URL}/api/billing/fulfill`, {
      userId,
      planId: sku.plan,
      tradeNo,
      storeId: input.storeId || null,
      months: sku.months,
      amount: sku.amount,
      label: sku.label,
      success: true,
    });
    return { ...result, target: "tuofang" };
  }

  if (sku.product === "novashift" || sku.product === "xuewubao") {
    await markHubSatelliteEntitlement({
      userId,
      product: sku.product,
      plan: sku.plan,
      months: sku.months,
    });
    const base =
      sku.product === "novashift" ? NOVASHIFT_SITE_URL : XUEWUBAO_SITE_URL;
    const result = await postFulfill(`${base}/api/billing/fulfill`, {
      userId,
      planId: sku.plan,
      tradeNo,
      months: sku.months,
      amount: sku.amount,
      label: sku.label,
      success: true,
    });
    // Hub marker is enough even if satellite fulfill is optional/noop.
    return {
      ok: true,
      status: result.ok ? result.status : 200,
      body: result.ok ? result.body : `hub_marked;satellite=${result.body}`,
      target: sku.product,
    };
  }

  return { ok: false, status: 400, body: "unsupported_product", target: sku.product };
}
