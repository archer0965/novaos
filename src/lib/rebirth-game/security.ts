/**
 * 重生短劇 — API 邊界資安：來源校驗、Rate Limit、竄改 payload 拒絕、物理極限。
 * 伺服器權威邏輯仍在 server-authority；本檔負責請求層防護與共用校驗。
 */

import { NextResponse } from "next/server";
import {
  ACTION_MAX_PER_MINUTE,
  ACTION_MAX_PER_SECOND,
  ACTION_MIN_INTERVAL_MS,
  CHECKOUT_MAX_PER_MINUTE,
  DAILY_FREE_BOOST_LIMIT,
  FREE_BOOST_SECONDS,
  LEADERBOARD_MAX_PER_MINUTE,
  MERGE_MAX_PER_MINUTE,
  OFFLINE_MAX_WALL_HOURS,
  PHYSICS_OFFLINE_GAIN_MULT,
  PHYSICS_SAFETY_MULTIPLIER,
  PROFILE_WRITE_MAX_PER_MINUTE,
  TRIGGER_BURST_SECONDS,
  TRIGGER_MAX_PER_MINUTE,
} from "@/lib/rebirth-game/constants";
import { totalProductionPerSecond } from "@/lib/rebirth-game/economy";
import {
  levelsMap,
  totalAssets,
  type RebirthGameState,
  type TalentLevels,
} from "@/lib/rebirth-game/game-state";
import { PRODUCTION_HOST, PRODUCTION_URL } from "@/lib/site";
import { createAdminClient } from "@/lib/supabase/admin";

const LOCKED_HOST = PRODUCTION_HOST;

export type RateLimitBucket =
  | "action"
  | "merge"
  | "checkout"
  | "leaderboard"
  | "profile_write";

type BucketState = { timestamps: number[] };

const buckets = new Map<string, BucketState>();

const BUCKET_LIMITS: Record<
  RateLimitBucket,
  { perSecond?: number; perMinute: number; minIntervalMs?: number }
> = {
  action: {
    perSecond: ACTION_MAX_PER_SECOND,
    perMinute: ACTION_MAX_PER_MINUTE,
    minIntervalMs: ACTION_MIN_INTERVAL_MS,
  },
  merge: { perMinute: MERGE_MAX_PER_MINUTE },
  checkout: { perMinute: CHECKOUT_MAX_PER_MINUTE },
  leaderboard: { perMinute: LEADERBOARD_MAX_PER_MINUTE },
  profile_write: { perMinute: PROFILE_WRITE_MAX_PER_MINUTE },
};

function prune(timestamps: number[], now: number, windowMs: number) {
  const cut = now - windowMs;
  let i = 0;
  while (i < timestamps.length && timestamps[i] < cut) i += 1;
  if (i > 0) timestamps.splice(0, i);
}

/**
 * 進程內滑動視窗限流（Serverless 多實例下為最佳努力；
 * 權威節流另見 game_state.authority 與 trigger 視窗）。
 */
export function consumeRateLimit(
  bucket: RateLimitBucket,
  key: string,
  now = Date.now()
): { ok: true } | { ok: false; retryAfterSec: number; code: "RATE_LIMIT" } {
  const limits = BUCKET_LIMITS[bucket];
  const mapKey = `${bucket}:${key}`;
  let state = buckets.get(mapKey);
  if (!state) {
    state = { timestamps: [] };
    buckets.set(mapKey, state);
  }
  prune(state.timestamps, now, 60_000);

  if (limits.minIntervalMs && state.timestamps.length > 0) {
    const last = state.timestamps[state.timestamps.length - 1];
    if (now - last < limits.minIntervalMs) {
      return {
        ok: false,
        retryAfterSec: Math.ceil(limits.minIntervalMs / 1000) || 1,
        code: "RATE_LIMIT",
      };
    }
  }

  if (limits.perSecond != null) {
    const recent = state.timestamps.filter((t) => now - t < 1000);
    if (recent.length >= limits.perSecond) {
      return { ok: false, retryAfterSec: 1, code: "RATE_LIMIT" };
    }
  }

  if (state.timestamps.length >= limits.perMinute) {
    const oldest = state.timestamps[0] || now;
    return {
      ok: false,
      retryAfterSec: Math.max(1, Math.ceil((60_000 - (now - oldest)) / 1000)),
      code: "RATE_LIMIT",
    };
  }

  state.timestamps.push(now);
  // 防止 Map 無限成長
  if (buckets.size > 5000) {
    const first = buckets.keys().next().value;
    if (first) buckets.delete(first);
  }
  return { ok: true };
}

export function clientIpFromRequest(request: Request): string {
  const xf = request.headers.get("x-forwarded-for");
  if (xf) return xf.split(",")[0]?.trim() || "unknown";
  return (
    request.headers.get("x-real-ip") ||
    request.headers.get("cf-connecting-ip") ||
    "unknown"
  );
}

/** 官方允許來源（寫入 API）；ECPay callback 不走此檢查。 */
export function isAllowedGameOrigin(origin: string | null): boolean {
  if (!origin) return true; // 同源 fetch／非瀏覽器常無 Origin
  try {
    const url = new URL(origin);
    const host = url.hostname.toLowerCase();
    if (host === LOCKED_HOST) return true;
    if (host === `www.${LOCKED_HOST}`) return true;
    if (host === "localhost" || host === "127.0.0.1") return true;
    // 既有 Vercel 專案預覽（僅非 production 寫入允許；production 拒絕）
    if (
      process.env.NODE_ENV !== "production" &&
      host.endsWith(".vercel.app")
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function rejectIfDisallowedOrigin(
  request: Request
): NextResponse | null {
  const origin = request.headers.get("origin");
  if (!isAllowedGameOrigin(origin)) {
    void logSecurityAnomaly({
      userId: null,
      action: "origin_blocked",
      meta: {
        origin,
        path: new URL(request.url).pathname,
        ip: clientIpFromRequest(request),
      },
    });
    return NextResponse.json(
      { error: "跨域請求已被拒絕", code: "ORIGIN_DENIED" },
      {
        status: 403,
        headers: {
          "Cache-Control": "no-store",
          Vary: "Origin",
        },
      }
    );
  }
  return null;
}

export function gameApiCorsHeaders(request: Request): HeadersInit {
  const origin = request.headers.get("origin");
  const headers: Record<string, string> = {
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "SAMEORIGIN",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Cross-Origin-Resource-Policy": "same-origin",
  };
  if (origin && isAllowedGameOrigin(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Credentials"] = "true";
    headers["Access-Control-Allow-Methods"] = "GET,POST,PUT,OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization";
    headers.Vary = "Origin";
  } else if (!origin) {
    // 同源
    headers["Access-Control-Allow-Origin"] = PRODUCTION_URL;
  }
  return headers;
}

export function jsonWithGameHeaders(
  request: Request,
  body: unknown,
  init?: { status?: number; headers?: HeadersInit }
) {
  return NextResponse.json(body, {
    status: init?.status ?? 200,
    headers: {
      ...gameApiCorsHeaders(request),
      ...(init?.headers || {}),
    },
  });
}

export function rateLimitResponse(
  request: Request,
  retryAfterSec: number
) {
  return jsonWithGameHeaders(
    request,
    {
      error: "請求過於頻繁，請稍後再試",
      code: "RATE_LIMIT",
      retryAfterSec,
    },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfterSec) },
    }
  );
}

/**
 * 前端只允許傳動作；若夾帶數值欄位 → 直接 400。
 */
export const TAMPER_PAYLOAD_KEYS = [
  "wealthAssets",
  "ghostAssets",
  "beastAssets",
  "wealth_score",
  "ghost_score",
  "beast_score",
  "total_score",
  "totalScore",
  "prestige_points",
  "prestigePoints",
  "prestige_count",
  "prestigeCount",
  "realm_stage",
  "realmStage",
  "talent_levels",
  "talentLevels",
  "game_state",
  "gameState",
  "ad_free_expires_at",
  "season_pass_active",
  "lastSettledAt",
  "coins",
  "gold",
  "score",
] as const;

export function findTamperPayloadKeys(
  body: Record<string, unknown>
): string[] {
  return TAMPER_PAYLOAD_KEYS.filter((k) =>
    Object.prototype.hasOwnProperty.call(body, k)
  );
}

export async function logSecurityAnomaly(input: {
  userId: string | null;
  action: string;
  meta?: Record<string, unknown>;
}): Promise<void> {
  console.warn("[rebirth-game/security]", input.action, input.meta || {});
  try {
    const admin = createAdminClient();
    const row: Record<string, unknown> = {
      action: `security:${input.action}`,
      meta: {
        ...(input.meta || {}),
        at: new Date().toISOString(),
      },
    };
    if (input.userId) row.user_id = input.userId;
    // game_action_log.user_id NOT NULL — 無 user 時只打 console
    if (!input.userId) return;
    const { error } = await admin.from("game_action_log").insert(row);
    if (error && error.code !== "42P01") {
      console.warn("[rebirth-game/security] log insert", error.message);
    }
  } catch (error) {
    console.warn("[rebirth-game/security] log failed", error);
  }
}

/**
 * 依伺服器時鐘與理論產速，估算自錨點以來「物理上」可累積的最大總資產。
 * 用於轉生／突破前防速度掛與灌值。
 */
export function theoreticalMaxTotalAssets(input: {
  state: RebirthGameState;
  talents: TalentLevels;
  prestigePoints: number;
  seasonPassActive?: boolean;
  now: Date;
  /** 帳號／存檔建立時間（ISO） */
  profileCreatedAt?: string | null;
}): {
  maxTotal: number;
  elapsedSeconds: number;
  ratePerSecond: number;
  anchorIso: string;
} {
  const nowMs = input.now.getTime();
  const candidates: number[] = [];
  const prestigeAt = input.state.lastPrestigeAt
    ? Date.parse(input.state.lastPrestigeAt)
    : NaN;
  if (Number.isFinite(prestigeAt)) candidates.push(prestigeAt);
  const created = input.profileCreatedAt
    ? Date.parse(input.profileCreatedAt)
    : NaN;
  if (Number.isFinite(created)) candidates.push(created);
  const settled = Date.parse(input.state.lastSettledAt);
  // lastSettledAt 可能被設成 now（剛結算）；用較早錨點估「自重置以來」
  let anchorMs =
    candidates.length > 0
      ? Math.min(...candidates)
      : Number.isFinite(settled)
        ? settled
        : nowMs;
  if (anchorMs > nowMs) anchorMs = nowMs;

  let elapsedSeconds = Math.max(0, Math.floor((nowMs - anchorMs) / 1000));
  elapsedSeconds = Math.min(elapsedSeconds, OFFLINE_MAX_WALL_HOURS * 3600);

  const ratePerSecond = totalProductionPerSecond({
    levels: levelsMap(input.state),
    talents: input.talents,
    prestigePoints: input.prestigePoints,
    seasonPassActive: input.seasonPassActive,
  });

  const days = Math.max(1, Math.ceil(elapsedSeconds / 86400));
  const boostSeconds = days * DAILY_FREE_BOOST_LIMIT * FREE_BOOST_SECONDS;
  const triggerSeconds =
    (TRIGGER_MAX_PER_MINUTE * (elapsedSeconds / 60)) * TRIGGER_BURST_SECONDS;

  const raw =
    ratePerSecond *
    (elapsedSeconds * PHYSICS_OFFLINE_GAIN_MULT +
      boostSeconds +
      triggerSeconds);
  const maxTotal =
    (Number.isFinite(raw) ? raw : 0) * PHYSICS_SAFETY_MULTIPLIER + 1_000;

  return {
    maxTotal: Math.max(1_000, maxTotal),
    elapsedSeconds,
    ratePerSecond,
    anchorIso: new Date(anchorMs).toISOString(),
  };
}

export function assertAssetsWithinPhysics(input: {
  state: RebirthGameState;
  talents: TalentLevels;
  prestigePoints: number;
  seasonPassActive?: boolean;
  now: Date;
  profileCreatedAt?: string | null;
  context: "prestige" | "breakthrough" | "merge";
}): { ok: true } | { ok: false; reason: string; details: Record<string, unknown> } {
  const current = totalAssets(input.state);
  const theory = theoreticalMaxTotalAssets(input);
  if (current <= theory.maxTotal) return { ok: true };
  return {
    ok: false,
    reason: "數值成長超過伺服器物理極限，已拒絕寫入",
    details: {
      context: input.context,
      current,
      maxTotal: theory.maxTotal,
      elapsedSeconds: theory.elapsedSeconds,
      ratePerSecond: theory.ratePerSecond,
      anchorIso: theory.anchorIso,
    },
  };
}
