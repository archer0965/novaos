/**
 * Satellite product SKUs billed through the NovaOS hub ECPay merchant.
 * Keep prices aligned with each product's own pricing cards.
 */

export type SatelliteProductId =
  | "novashift"
  | "xuewubao"
  | "tuofang"
  | "novashield"
  | "agua";

export type SatelliteSku = {
  product: SatelliteProductId;
  plan: string;
  amount: number;
  months: number;
  label: string;
  itemName: string;
  tradeDesc: string;
  clientBackUrl: string;
};

const TUOFANG_ORIGIN = "https://tuofang-tour.vercel.app";
const NOVASHIFT_ORIGIN = "https://nova-shift-ten.vercel.app";
const XUEWUBAO_ORIGIN = "https://xuewubao.vercel.app";
const AGUA_ORIGIN = "https://agua-weld.vercel.app";

const SKUS: Record<string, SatelliteSku> = {
  "novashift:basic": {
    product: "novashift",
    plan: "basic",
    amount: 99,
    months: 1,
    label: "拓班基本版",
    itemName: "拓班 NovaShift 基本版 月繳",
    tradeDesc: "拓班小店排班訂閱",
    clientBackUrl: `${NOVASHIFT_ORIGIN}/?paid=1&plan=basic`,
  },
  "novashift:full": {
    product: "novashift",
    plan: "full",
    amount: 199,
    months: 1,
    label: "拓班完整版",
    itemName: "拓班 NovaShift 完整版 月繳",
    tradeDesc: "拓班小店排班訂閱",
    clientBackUrl: `${NOVASHIFT_ORIGIN}/?paid=1&plan=full`,
  },
  "xuewubao:basic": {
    product: "xuewubao",
    plan: "basic",
    amount: 199,
    months: 1,
    label: "學務寶基本版",
    itemName: "學務寶 基本版 月繳",
    tradeDesc: "學務寶班務訂閱",
    clientBackUrl: `${XUEWUBAO_ORIGIN}/?paid=1&plan=basic`,
  },
  "xuewubao:full": {
    product: "xuewubao",
    plan: "full",
    amount: 399,
    months: 1,
    label: "學務寶完整版",
    itemName: "學務寶 完整版 月繳",
    tradeDesc: "學務寶班務訂閱",
    clientBackUrl: `${XUEWUBAO_ORIGIN}/?paid=1&plan=full`,
  },
  "tuofang:pro_monthly": {
    product: "tuofang",
    plan: "pro_monthly",
    amount: 199,
    months: 1,
    label: "拓房個人版月繳",
    itemName: "拓房帶看通 個人版 月繳",
    tradeDesc: "拓房帶看通訂閱",
    clientBackUrl: `${TUOFANG_ORIGIN}/dashboard/billing?paid=1`,
  },
  "tuofang:pro_yearly": {
    product: "tuofang",
    plan: "pro_yearly",
    amount: 1990,
    months: 12,
    label: "拓房個人版年繳",
    itemName: "拓房帶看通 個人版 年繳",
    tradeDesc: "拓房帶看通訂閱",
    clientBackUrl: `${TUOFANG_ORIGIN}/dashboard/billing?paid=1`,
  },
  "tuofang:team_monthly": {
    product: "tuofang",
    plan: "team_monthly",
    amount: 990,
    months: 1,
    label: "拓房團隊版月繳",
    itemName: "拓房帶看通 團隊版 月繳",
    tradeDesc: "拓房帶看通訂閱",
    clientBackUrl: `${TUOFANG_ORIGIN}/dashboard/billing?paid=1`,
  },
  "tuofang:team_yearly": {
    product: "tuofang",
    plan: "team_yearly",
    amount: 9900,
    months: 12,
    label: "拓房團隊版年繳",
    itemName: "拓房帶看通 團隊版 年繳",
    tradeDesc: "拓房帶看通訂閱",
    clientBackUrl: `${TUOFANG_ORIGIN}/dashboard/billing?paid=1`,
  },
  "tuofang:enterprise_monthly": {
    product: "tuofang",
    plan: "enterprise_monthly",
    amount: 1590,
    months: 1,
    label: "拓房企業版月繳",
    itemName: "拓房帶看通 企業版 月繳",
    tradeDesc: "拓房帶看通訂閱",
    clientBackUrl: `${TUOFANG_ORIGIN}/dashboard/billing?paid=1`,
  },
  "tuofang:enterprise_yearly": {
    product: "tuofang",
    plan: "enterprise_yearly",
    amount: 15900,
    months: 12,
    label: "拓房企業版年繳",
    itemName: "拓房帶看通 企業版 年繳",
    tradeDesc: "拓房帶看通訂閱",
    clientBackUrl: `${TUOFANG_ORIGIN}/dashboard/billing?paid=1`,
  },
  "novashield:monthly": {
    product: "novashield",
    plan: "monthly",
    amount: 199,
    months: 1,
    label: "商譽寶專業版月繳",
    itemName: "Nova商譽寶 專業版 月繳",
    tradeDesc: "Nova商譽寶專業版",
    clientBackUrl: "https://paycheck.com.de/novashield/admin?payment=pending",
  },
  "agua:pro": {
    product: "agua",
    plan: "pro",
    amount: 99,
    months: 1,
    label: "阿卦 Pro",
    itemName: "阿卦 Pro 月繳",
    tradeDesc: "阿卦命理訂閱",
    clientBackUrl: `${AGUA_ORIGIN}/?paid=1&plan=pro`,
  },
  "novashield:yearly": {
    product: "novashield",
    plan: "yearly",
    amount: 1990,
    months: 12,
    label: "商譽寶專業版年繳",
    itemName: "Nova商譽寶 專業版 年繳",
    tradeDesc: "Nova商譽寶專業版",
    clientBackUrl: "https://paycheck.com.de/novashield/admin?payment=pending",
  },
};

export const SATELLITE_PRODUCTS: SatelliteProductId[] = [
  "novashift",
  "xuewubao",
  "tuofang",
  "novashield",
  "agua",
];

export function isSatelliteProductId(
  value: string | null | undefined
): value is SatelliteProductId {
  return (
    value === "novashift" ||
    value === "xuewubao" ||
    value === "tuofang" ||
    value === "novashield" ||
    value === "agua"
  );
}

export function satelliteOrderPrefix(product: SatelliteProductId): string {
  if (product === "novashift") return "NS";
  if (product === "xuewubao") return "XW";
  if (product === "tuofang") return "TF";
  if (product === "agua") return "AG";
  return "NV";
}

export function resolveSatelliteSku(
  product: string,
  plan: string
): SatelliteSku | null {
  const p = product.trim().toLowerCase();
  const pl = plan.trim().toLowerCase();
  return SKUS[`${p}:${pl}`] || null;
}

export function encodeSatellitePlanField(sku: SatelliteSku): string {
  return `${sku.product}:${sku.plan}`;
}

export function parseSatellitePlanField(
  raw: string | null | undefined
): SatelliteSku | null {
  const parts = (raw || "").split(":");
  if (parts.length < 2) return null;
  if (!isSatelliteProductId(parts[0])) return null;
  return resolveSatelliteSku(parts[0], parts[1]);
}

export function defaultPlanForProduct(product: SatelliteProductId): string {
  if (product === "novashield") return "monthly";
  if (product === "tuofang") return "pro_monthly";
  if (product === "agua") return "pro";
  return "full";
}
