/**
 * NovaOS 統一金流門面 — 嚴禁模組自建獨立金流。
 * 實際 CheckMac／AutoSubmit 委派既有 `@/lib/ecpay`。
 */
import {
  buildAutoSubmitHtml,
  buildCheckoutParams,
  checkEcpayGatewayHealth,
  type EcpayOrderInput,
} from "@/lib/ecpay";
import { getSiteUrl } from "@/lib/site";

export type NovaPaymentAppCode =
  | "calcboom"
  | "novashield"
  | "novaos"
  | "dimension"
  | "novashift"
  | "xuewubao"
  | "tuofang";

export type CreateNovaOrderInput = {
  appCode: NovaPaymentAppCode;
  userId: string;
  amount: number;
  merchantTradeNo: string;
  tradeDesc: string;
  itemName: string;
  /** Server callback path, e.g. /api/calcboom/checkout/callback */
  returnPath: string;
  /** Browser return path */
  clientBackPath: string;
  /** CustomField2 payload (sku / plan encoding) */
  orderField: string;
  /** Optional override for CustomField1 (defaults to userId) */
  customField1?: string;
};

export type NovaCheckoutBundle = {
  paymentUrl: string;
  params: Record<string, string>;
  html: string;
  merchantTradeNo: string;
  amount: number;
  appCode: NovaPaymentAppCode;
};

export async function assertEcpayReady() {
  const gateway = await checkEcpayGatewayHealth();
  if (!gateway.ok) {
    const err = new Error(gateway.message || "ECPay gateway unavailable");
    (err as Error & { code?: string; gateway?: unknown }).code =
      gateway.code || "ECPAY_GATEWAY";
    (err as Error & { gateway?: unknown }).gateway = gateway;
    throw err;
  }
  return gateway;
}

/** Build ECPay auto-submit checkout for any NovaOS app_code. */
export function createEcpayCheckout(input: CreateNovaOrderInput): NovaCheckoutBundle {
  const baseUrl = getSiteUrl();
  const orderInput: EcpayOrderInput = {
    merchantTradeNo: input.merchantTradeNo.slice(0, 20),
    totalAmount: Math.round(input.amount),
    tradeDesc: input.tradeDesc.slice(0, 200),
    itemName: input.itemName.slice(0, 200),
    returnURL: `${baseUrl}${input.returnPath}`,
    clientBackURL: `${baseUrl}${input.clientBackPath}`,
    customField1: input.customField1 || input.userId,
    customField2: input.orderField,
  };

  const { paymentUrl, params } = buildCheckoutParams(orderInput);
  const html = buildAutoSubmitHtml(paymentUrl, params);

  return {
    paymentUrl,
    params,
    html,
    merchantTradeNo: orderInput.merchantTradeNo,
    amount: orderInput.totalAmount,
    appCode: input.appCode,
  };
}

export {
  buildAutoSubmitHtml,
  buildCheckoutParams,
  checkEcpayGatewayHealth,
  verifyCheckMacValueAuto,
} from "@/lib/ecpay";
