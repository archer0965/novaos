import { CALCBOOM_BASE_PATH, CALCBOOM_PRODUCT } from "@/lib/calcboom/constants";
import { LEGAL_PAYMENT_PROOF_NOTICE } from "@/lib/legal";

export const CALCBOOM_LEGAL_LAST_UPDATED = "2026 年 3 月 2 日";
export const CALCBOOM_LEGAL_LAST_UPDATED_ISO = "2026-03-02";

export const CALCBOOM_TERMS_PATH = `${CALCBOOM_BASE_PATH}/terms`;
export const CALCBOOM_PRIVACY_PATH = `${CALCBOOM_BASE_PATH}/privacy`;

/** 結果區／分享區精簡免責（勿過長，避免干擾主流程） */
export const CALCBOOM_SHORT_DISCLAIMER =
  "試算結果僅供參考，非財務、投資、稅務或法律建議；實際盈虧與決策由您自行承擔。請勿輸入身分證字號、完整銀行帳號、信用卡號或其他敏感個資。";

export const CALCBOOM_LEGAL_LINKS = [
  { href: CALCBOOM_TERMS_PATH, label: "使用條款" },
  { href: CALCBOOM_PRIVACY_PATH, label: "隱私權聲明" },
  { href: "/refund", label: "付費／退款" },
  { href: "/legal", label: "NovaOS 法律中心" },
] as const;

export const CALCBOOM_PAYMENT_NOTICE = LEGAL_PAYMENT_PROOF_NOTICE;

export const CALCBOOM_LEGAL_META = {
  productName: CALCBOOM_PRODUCT.name,
  productNameEn: CALCBOOM_PRODUCT.nameEn,
} as const;
