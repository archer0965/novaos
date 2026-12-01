/** CalcBoom 算爆它 — permanent hub module paths & commerce codes */

export const CALCBOOM_APP_CODE = "calcboom" as const;
export const CALCBOOM_MODULE = "calcboom" as const;
export const CALCBOOM_BASE_PATH = "/calcboom";
export const CALCBOOM_API_PREFIX = "/api/calcboom";

/** NT$49 一次解鎖進階避坑分析＋歷史儲存 */
export const CALCBOOM_UNLOCK_PRICE = 49;
export const CALCBOOM_UNLOCK_SKU = "full_unlock" as const;

export const CALCBOOM_PRODUCT = {
  name: "CalcBoom 算爆它",
  nameEn: "CalcBoom",
  tagline: "社交算帳與避坑神算｜一算就想分享到 Threads",
  blurb: "網購代購、副業時薪、訂閱隱形成本——算出真相、產出爆款圖卡。",
} as const;

/** Open Graph / Twitter 分享圖（1200×630）。Bump v 當圖檔更新。 */
export const CALCBOOM_OG_IMAGE = "/og-calcboom.jpg?v=20260302";
export const CALCBOOM_OG_IMAGE_ALT =
  "CalcBoom 算爆它｜這筆 OG／分期到底有沒有虧？一鍵算出真實入手價與隱藏陷阱";

export function calcboomLoginPath(next = CALCBOOM_BASE_PATH): string {
  return `/login?next=${encodeURIComponent(next)}`;
}

export function encodeCalcboomOrderField(sku: string, amount: number): string {
  return `${CALCBOOM_APP_CODE}:${sku}:${amount}`;
}

export function parseCalcboomOrderField(
  raw: string
): { appCode: string; sku: string; amount: number } | null {
  const parts = (raw || "").trim().split(":");
  if (parts.length < 3) return null;
  const [appCode, sku, amountRaw] = parts;
  const amount = Math.round(Number(amountRaw));
  if (appCode !== CALCBOOM_APP_CODE || !sku || !(amount > 0)) return null;
  return { appCode, sku, amount };
}
