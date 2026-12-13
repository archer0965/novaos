/**
 * Platform owner / 站長帳號 — single source of truth for NovaOS + satellites.
 *
 * Rules for every current and future sub-site:
 * 1. `archer0965@gmail.com` is always a platform admin (hard-coded; cannot be
 *    removed by ADMIN_EMAILS env alone).
 * 2. Platform admins get full product access (unlimited / highest tier) with
 *    no expiry — do not gate behind paid checkout.
 * 3. Prefer verifying via NovaOS `GET /api/subscription` (Bearer NOVAOS_API_KEY)
 *    which returns `isAdmin` + `fullAccess`; fall back to local whitelist that
 *    always unions with PLATFORM_OWNER_EMAILS.
 * 4. When adding a new satellite: copy this constant (or import equivalent),
 *    wire admin checks to unlock the top plan, and register the site in
 *    `ecosystem/sites.json` + `product-ecosystem.ts`.
 */

export const PLATFORM_OWNER_EMAIL = "archer0965@gmail.com" as const;

/** Always-on owner emails (lowercase). */
export const PLATFORM_OWNER_EMAILS = [PLATFORM_OWNER_EMAIL] as const;

export function normalizeEmail(email: string | null | undefined): string {
  return (email || "").trim().toLowerCase();
}

export function isPlatformOwnerEmail(
  email: string | null | undefined
): boolean {
  const e = normalizeEmail(email);
  if (!e) return false;
  return (PLATFORM_OWNER_EMAILS as readonly string[]).includes(e);
}

/**
 * Merge env ADMIN_EMAILS with hard-coded owners so an incomplete env list
 * can never drop the platform owner.
 */
export function resolveAdminEmails(envValue?: string | null): string[] {
  const fromEnv = (envValue ?? process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return Array.from(
    new Set([
      ...PLATFORM_OWNER_EMAILS.map((e) => e.toLowerCase()),
      ...fromEnv,
    ])
  );
}
