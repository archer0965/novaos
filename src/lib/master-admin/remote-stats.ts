/**
 * Server-only fetch of satellite product admin stats.
 * Uses NOVAOS_API_KEY — never import this module from client components.
 */

export type RemoteProductId = "novashift" | "xuewubao";

export type RemoteProductMeta = {
  name: string;
  slug: string;
  url: string;
  brand: string;
  pricingTWDperMonth: Record<string, number>;
};

export type NovashiftStats = {
  plan?: string;
  employees?: number;
  skills?: number;
  assignments?: number;
  pendingSwaps?: number;
  clocks?: number;
  [key: string]: unknown;
};

export type XuewubaoStats = {
  plan?: string;
  students?: number;
  classes?: number;
  overduePayments?: number;
  unpaidAmount?: number;
  pendingMakeups?: number;
  attendance?: number;
  [key: string]: unknown;
};

export type RemoteStatsSnapshot = {
  id: RemoteProductId;
  status: "ok" | "empty" | "error" | "unconfigured";
  product: RemoteProductMeta | null;
  stats: Record<string, unknown> | null;
  source: string | null;
  note: string | null;
  syncedAt: string | null;
  generatedAt: string | null;
  error: string | null;
  lastSuccessAt: string | null;
  /** Estimated MRR from synced plan tier when available. */
  estimatedMrr: number | null;
};

const ENDPOINTS: Record<
  RemoteProductId,
  { url: string; fallbackProduct: RemoteProductMeta }
> = {
  novashift: {
    url: "https://nova-shift-ten.vercel.app/api/admin/stats",
    fallbackProduct: {
      name: "拓班 NovaShift",
      slug: "nova-shift",
      url: "https://nova-shift-ten.vercel.app",
      brand: "拓新雲端 NovaOS",
      pricingTWDperMonth: { free: 0, basic: 99, full: 199 },
    },
  },
  xuewubao: {
    url: "https://xuewubao.vercel.app/api/admin/stats",
    fallbackProduct: {
      name: "學務寶",
      slug: "xuewubao",
      url: "https://xuewubao.vercel.app",
      brand: "拓新雲端 NovaOS",
      pricingTWDperMonth: { free: 0, basic: 199, full: 399 },
    },
  },
};

const FETCH_TIMEOUT_MS = 8_000;

/** In-memory last-success cache (survives within the Node process / warm lambda). */
const lastSuccess = new Map<
  RemoteProductId,
  { at: string; snapshot: Omit<RemoteStatsSnapshot, "status" | "error" | "lastSuccessAt"> }
>();

function estimateMrr(
  product: RemoteProductMeta | null,
  stats: Record<string, unknown> | null
): number | null {
  if (!product || !stats) return null;
  const plan = String(stats.plan || "").toLowerCase();
  const pricing = product.pricingTWDperMonth || {};
  if (plan && typeof pricing[plan] === "number") return pricing[plan];
  return null;
}

function parseProduct(raw: unknown, fallback: RemoteProductMeta): RemoteProductMeta {
  if (!raw || typeof raw !== "object") return fallback;
  const p = raw as Record<string, unknown>;
  return {
    name: typeof p.name === "string" ? p.name : fallback.name,
    slug: typeof p.slug === "string" ? p.slug : fallback.slug,
    url: typeof p.url === "string" ? p.url : fallback.url,
    brand: typeof p.brand === "string" ? p.brand : fallback.brand,
    pricingTWDperMonth:
      p.pricingTWDperMonth && typeof p.pricingTWDperMonth === "object"
        ? (p.pricingTWDperMonth as Record<string, number>)
        : fallback.pricingTWDperMonth,
  };
}

async function fetchOne(id: RemoteProductId): Promise<RemoteStatsSnapshot> {
  const { url, fallbackProduct } = ENDPOINTS[id];
  const apiKey = process.env.NOVAOS_API_KEY?.trim();
  const cached = lastSuccess.get(id);

  if (!apiKey) {
    return {
      id,
      status: "unconfigured",
      product: fallbackProduct,
      stats: null,
      source: null,
      note: "伺服器未設定 NOVAOS_API_KEY，無法向產品站抓取統計",
      syncedAt: null,
      generatedAt: null,
      error: "NOVAOS_API_KEY 未設定",
      lastSuccessAt: cached?.at ?? null,
      estimatedMrr: null,
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: controller.signal,
    });

    if (!res.ok) {
      return {
        id,
        status: "error",
        product: fallbackProduct,
        stats: cached?.snapshot.stats ?? null,
        source: cached?.snapshot.source ?? null,
        note: cached?.snapshot.note ?? null,
        syncedAt: cached?.snapshot.syncedAt ?? null,
        generatedAt: cached?.snapshot.generatedAt ?? null,
        error:
          res.status === 401
            ? "授權失敗（401）：請確認三站 NOVAOS_API_KEY 一致"
            : `抓取失敗 HTTP ${res.status}`,
        lastSuccessAt: cached?.at ?? null,
        estimatedMrr: estimateMrr(
          fallbackProduct,
          cached?.snapshot.stats ?? null
        ),
      };
    }

    const json = (await res.json()) as {
      product?: unknown;
      source?: string;
      note?: string;
      stats?: Record<string, unknown> | null;
      syncedAt?: string | null;
      generatedAt?: string;
    };

    const product = parseProduct(json.product, fallbackProduct);
    const stats =
      json.stats && typeof json.stats === "object" ? json.stats : null;
    const generatedAt = json.generatedAt || new Date().toISOString();
    const snapshotBase = {
      id,
      product,
      stats,
      source: json.source || null,
      note: json.note || null,
      syncedAt: json.syncedAt || null,
      generatedAt,
      estimatedMrr: estimateMrr(product, stats),
    };

    lastSuccess.set(id, { at: generatedAt, snapshot: snapshotBase });

    return {
      ...snapshotBase,
      status: stats ? "ok" : "empty",
      error: null,
      lastSuccessAt: generatedAt,
    };
  } catch (err) {
    const aborted =
      err instanceof Error &&
      (err.name === "AbortError" || /aborted/i.test(err.message));
    return {
      id,
      status: "error",
      product: fallbackProduct,
      stats: cached?.snapshot.stats ?? null,
      source: cached?.snapshot.source ?? null,
      note: cached?.snapshot.note ?? null,
      syncedAt: cached?.snapshot.syncedAt ?? null,
      generatedAt: cached?.snapshot.generatedAt ?? null,
      error: aborted
        ? `連線逾時（>${FETCH_TIMEOUT_MS / 1000}s）`
        : err instanceof Error
          ? err.message
          : "抓取失敗",
      lastSuccessAt: cached?.at ?? null,
      estimatedMrr: estimateMrr(
        fallbackProduct,
        cached?.snapshot.stats ?? null
      ),
    };
  } finally {
    clearTimeout(timer);
  }
}

export function emptyRemoteSnapshot(
  id: RemoteProductId,
  error = "遠端抓取異常"
): RemoteStatsSnapshot {
  const fallback = ENDPOINTS[id].fallbackProduct;
  return {
    id,
    status: "error",
    product: fallback,
    stats: null,
    source: null,
    note: null,
    syncedAt: null,
    generatedAt: null,
    error,
    lastSuccessAt: null,
    estimatedMrr: null,
  };
}

export async function fetchRemoteProductStats(
  ids: RemoteProductId[] = ["novashift", "xuewubao"]
): Promise<Record<RemoteProductId, RemoteStatsSnapshot>> {
  const results = await Promise.all(ids.map((id) => fetchOne(id)));
  const map = Object.fromEntries(results.map((r) => [r.id, r])) as Partial<
    Record<RemoteProductId, RemoteStatsSnapshot>
  >;
  return {
    novashift: map.novashift ?? emptyRemoteSnapshot("novashift"),
    xuewubao: map.xuewubao ?? emptyRemoteSnapshot("xuewubao"),
  };
}

export function remoteSubscriptionRevenue(
  remotes: Record<RemoteProductId, RemoteStatsSnapshot>
): number {
  let total = 0;
  for (const snap of Object.values(remotes)) {
    if (typeof snap.estimatedMrr === "number") total += snap.estimatedMrr;
  }
  return Math.round(total);
}
