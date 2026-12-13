import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ensureAdminProfile, isAdminEmail } from "@/lib/admin";
import { normalizeModules, PAID_MODULE_IDS } from "@/lib/novaos";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Satellite products (拓班／學務寶／拓房…) call this with Bearer NOVAOS_API_KEY
 * to resolve a verified NovaOS account's subscription + admin flag.
 *
 * Query: userId=... and/or email=...
 *
 * Platform admins (see `src/lib/platform-admin.ts`) always receive:
 * `isAdmin: true`, `fullAccess: true`, `plan: "unlimited"`, all paid modules.
 */
function authorized(req: Request): boolean {
  const key = process.env.NOVAOS_API_KEY?.trim();
  if (!key) return false;
  const auth = req.headers.get("authorization") || "";
  return auth === `Bearer ${key}`;
}

export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const userId = url.searchParams.get("userId")?.trim() || "";
  const emailRaw = url.searchParams.get("email")?.trim().toLowerCase() || "";
  const product = url.searchParams.get("product")?.trim().toLowerCase() || "";

  if (!userId && !emailRaw) {
    return NextResponse.json(
      { error: "userId or email required" },
      { status: 400 }
    );
  }

  try {
    const admin = createAdminClient();
    let profile: {
      id: string;
      email: string | null;
      plan_type: string | null;
      billing_cycle: string | null;
      expires_at: string | null;
      trial_ends_at: string | null;
      active_modules: string[] | null;
    } | null = null;

    if (userId) {
      const { data } = await admin
        .from("profiles")
        .select(
          "id, email, plan_type, billing_cycle, expires_at, trial_ends_at, active_modules"
        )
        .eq("id", userId)
        .maybeSingle();
      profile = data;
    }

    if (!profile && emailRaw) {
      const { data } = await admin
        .from("profiles")
        .select(
          "id, email, plan_type, billing_cycle, expires_at, trial_ends_at, active_modules"
        )
        .eq("email", emailRaw)
        .maybeSingle();
      profile = data;
    }

    // Auth users table fallback for email → id when profile row missing
    if (!profile && emailRaw) {
      try {
        const { data: listed } = await admin.auth.admin.listUsers({
          page: 1,
          perPage: 200,
        });
        const match = listed?.users?.find(
          (u) => (u.email || "").toLowerCase() === emailRaw
        );
        if (match) {
          const { data } = await admin
            .from("profiles")
            .select(
              "id, email, plan_type, billing_cycle, expires_at, trial_ends_at, active_modules"
            )
            .eq("id", match.id)
            .maybeSingle();
          profile = data ?? {
            id: match.id,
            email: match.email || emailRaw,
            plan_type: "free",
            billing_cycle: null,
            expires_at: null,
            trial_ends_at: null,
            active_modules: [],
          };
        }
      } catch {
        /* ignore listUsers failures */
      }
    }

    const email = (profile?.email || emailRaw || "").toLowerCase();
    const isAdmin = isAdminEmail(email);

    // Persist unlimited entitlement when we can resolve a profile id
    if (isAdmin && profile?.id) {
      await ensureAdminProfile(profile.id);
    }

    const now = Date.now();
    const expiresMs = profile?.expires_at
      ? new Date(profile.expires_at).getTime()
      : NaN;
    const hubPlanActive =
      isAdmin ||
      profile?.plan_type === "unlimited" ||
      (Boolean(profile?.plan_type) &&
        profile?.plan_type !== "free" &&
        (Number.isNaN(expiresMs) || expiresMs > now));

    const activeModules = isAdmin
      ? normalizeModules(null, { bundle: true })
      : Array.isArray(profile?.active_modules)
        ? profile!.active_modules
        : [];

    // Satellite products store markers like "novashift:full" in active_modules.
    const productMarker = product
      ? activeModules
          .map((m) => String(m))
          .find((m) => m === product || m.startsWith(`${product}:`))
      : null;
    const productPlan = productMarker?.includes(":")
      ? productMarker.split(":")[1] || "full"
      : productMarker
        ? "full"
        : null;
    const productActive =
      Boolean(productPlan) &&
      (Number.isNaN(expiresMs) || expiresMs > now);

    const plan = isAdmin
      ? "unlimited"
      : product
        ? productPlan || "free"
        : profile?.plan_type || "free";
    const active = isAdmin || (product ? productActive : hubPlanActive);

    return NextResponse.json({
      ok: true,
      userId: profile?.id || userId || null,
      email: email || null,
      verified: Boolean(profile?.id),
      isAdmin,
      /** Satellites: treat as highest tier / all features unlocked. */
      fullAccess: isAdmin,
      plan,
      billingCycle: isAdmin ? "yearly" : profile?.billing_cycle || null,
      expiresAt: isAdmin ? null : profile?.expires_at || null,
      trialEndsAt: isAdmin ? null : profile?.trial_ends_at || null,
      activeModules,
      /** Explicit list of hub paid modules for admin (satellites may ignore). */
      paidModules: isAdmin ? [...PAID_MODULE_IDS] : undefined,
      active,
      product: product || null,
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[api/subscription]", error);
    return NextResponse.json({ error: "lookup failed" }, { status: 500 });
  }
}
