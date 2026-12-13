import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdminEmail } from "@/lib/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Satellite products (拓班／學務寶) call this with Bearer NOVAOS_API_KEY
 * to resolve a verified NovaOS account's subscription + admin flag.
 *
 * Query: userId=... and/or email=...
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
    const now = Date.now();
    const expiresMs = profile?.expires_at
      ? new Date(profile.expires_at).getTime()
      : NaN;
    const active =
      isAdmin ||
      profile?.plan_type === "unlimited" ||
      (Boolean(profile?.plan_type) &&
        profile?.plan_type !== "free" &&
        (Number.isNaN(expiresMs) || expiresMs > now));

    return NextResponse.json({
      ok: true,
      userId: profile?.id || userId || null,
      email: email || null,
      verified: Boolean(profile?.id),
      isAdmin,
      plan: isAdmin ? "unlimited" : profile?.plan_type || "free",
      billingCycle: profile?.billing_cycle || null,
      expiresAt: profile?.expires_at || null,
      trialEndsAt: profile?.trial_ends_at || null,
      activeModules: Array.isArray(profile?.active_modules)
        ? profile!.active_modules
        : [],
      active,
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[api/subscription]", error);
    return NextResponse.json({ error: "lookup failed" }, { status: 500 });
  }
}
