import {
  REBIRTH_GAME_MODULE,
  REBIRTH_GAME_PRODUCTS,
  isRebirthGameSku,
  type RebirthGameSku,
} from "@/lib/rebirth-game/constants";

export type RebirthGameOrderMeta = {
  module: typeof REBIRTH_GAME_MODULE;
  sku: RebirthGameSku;
  /** daily_pack 實付金額（30–60） */
  amount: number;
};

export function clampDailyPackAmount(raw: unknown): number {
  const n = Math.round(Number(raw));
  if (!Number.isFinite(n)) return REBIRTH_GAME_PRODUCTS.daily_pack.defaultAmount;
  return Math.min(
    REBIRTH_GAME_PRODUCTS.daily_pack.maxAmount,
    Math.max(REBIRTH_GAME_PRODUCTS.daily_pack.minAmount, n)
  );
}

export function resolveSkuAmount(
  sku: RebirthGameSku,
  requestedAmount?: number
): number {
  if (sku === "daily_pack") {
    return clampDailyPackAmount(
      requestedAmount ?? REBIRTH_GAME_PRODUCTS.daily_pack.defaultAmount
    );
  }
  if (sku === "ad_free_monthly") return REBIRTH_GAME_PRODUCTS.ad_free_monthly.amount;
  return REBIRTH_GAME_PRODUCTS.season_pass.amount;
}

export function skuDisplayName(sku: RebirthGameSku): string {
  return REBIRTH_GAME_PRODUCTS[sku].name;
}

/**
 * ECPay CustomField2：`rebirth_game:<sku>` 或 `rebirth_game:daily_pack:<amount>`
 */
export function encodeRebirthGameOrderField(
  sku: RebirthGameSku,
  amount?: number
): string {
  if (sku === "daily_pack") {
    return `${REBIRTH_GAME_MODULE}:${sku}:${resolveSkuAmount(sku, amount)}`;
  }
  return `${REBIRTH_GAME_MODULE}:${sku}`;
}

export function parseRebirthGameOrderField(
  raw: string | null | undefined
): RebirthGameOrderMeta | null {
  const parts = String(raw || "")
    .trim()
    .split(":")
    .filter(Boolean);
  if (parts[0] !== REBIRTH_GAME_MODULE) return null;
  const sku = parts[1];
  if (!isRebirthGameSku(sku)) return null;
  const amount =
    sku === "daily_pack"
      ? clampDailyPackAmount(parts[2])
      : resolveSkuAmount(sku);
  return { module: REBIRTH_GAME_MODULE, sku, amount };
}
