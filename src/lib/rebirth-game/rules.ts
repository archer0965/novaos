/**
 * 重生短劇 — 遊戲規則／服務條款／付費須知（文案與 NovaOS 官方法務頁對齊）
 */

import { NOVAOS_LEGAL } from "@/lib/novaos-trust";
import {
  GACHA_PITY_SSR,
  GACHA_PITY_UR,
  GACHA_RATES,
  GACHA_SINGLE_COST,
  GACHA_TEN_COST,
} from "@/lib/rebirth-game/gacha";
import { REBIRTH_GAME_PRODUCTS } from "@/lib/rebirth-game/constants";

export const TERMS_ACK_STORAGE_KEY = "novaos.rebirth_game.terms_ack_v1";

export type RulesSectionId = "rules" | "terms" | "payment";

export type RulesSection = {
  id: RulesSectionId;
  title: string;
  paragraphs: string[];
};

export const REBIRTH_GAME_RULES_SECTIONS: RulesSection[] = [
  {
    id: "rules",
    title: "遊戲規則",
    paragraphs: [
      "重生短劇放置遊戲為拓新雲端 NovaOS 內建模組。未登入可本地試玩；登入後存檔、排行榜與購買以伺服器為準。",
      "核心進度（資產、境界、轉生點 PP、天賦、召喚圖鑑與保底）由伺服器計算寫入。禁止使用外掛、腳本、封包竄改、記憶體修改、時間旅行或任何自動化工具刷榜／刷產。",
      `御鬼／御獸召喚：單抽消耗 ${GACHA_SINGLE_COST}、十連 ${GACHA_TEN_COST} 對應系資產。基礎機率 R ${(GACHA_RATES.R * 100).toFixed(1)}%、SR ${(GACHA_RATES.SR * 100).toFixed(1)}%、SSR ${(GACHA_RATES.SSR * 100).toFixed(1)}%、UR ${(GACHA_RATES.UR * 100).toFixed(1)}%。小保底每 ${GACHA_PITY_SSR} 抽必出 SSR 以上；大保底每 ${GACHA_PITY_UR} 抽必出 UR；抽到 UR 後重置 UR 保底計數。圖鑑與保底於轉生後保留，並計入御鬼榜／御獸榜／總榜。`,
      "營運方得視情況調整數值平衡、活動內容與排行榜規則；若偵測異常帳號，得暫時隱藏、重置分數或凍結相關功能，並保留法律追訴權利。",
      "遊戲內虛擬數值、道具、圖鑑與排行名次均無現金價值，禁止私下交易、轉讓或折現。",
    ],
  },
  {
    id: "terms",
    title: "服務條款",
    paragraphs: [
      "使用本遊戲即表示您同意拓新雲端 NovaOS 之服務條款與隱私權政策，並遵守台灣相關法規。",
      "您不得干擾服務運作、入侵系統、冒用他人帳號，或利用本服務從事詐欺、侵權或其他違法行為。",
      "我們可能因維護、資安或法規要求暫停或變更部分功能；重大變更將盡合理努力於站內或公告告知。",
      "排行榜與雲端存檔屬服務之一部分；因作弊、異常或爭議，營運方得採取合理處置而不另行補償遊戲內虛寶。",
    ],
  },
  {
    id: "payment",
    title: "付費與退款須知",
    paragraphs: [
      `本模組透過綠界 ECPay 販售數位商品：免廣告月卡 NT$${REBIRTH_GAME_PRODUCTS.ad_free_monthly.amount}（自入帳起效期 ${REBIRTH_GAME_PRODUCTS.ad_free_monthly.days} 天）、萬界通行證 NT$${REBIRTH_GAME_PRODUCTS.season_pass.amount}（啟用並發放加速資源）、每日限購突破包 NT$${REBIRTH_GAME_PRODUCTS.daily_pack.minAmount}～${REBIRTH_GAME_PRODUCTS.daily_pack.maxAmount}（每日限購 ${REBIRTH_GAME_PRODUCTS.daily_pack.dailyLimit} 次，發放掛機收益折算與突破材料）。`,
      "數位商品一經成功入帳（綠界回傳成功並通過簽章／冪等核對）即開始提供服務，除法令另有規定或商品重大瑕疵外，原則上不提供退款。詳細退款原則請見官網退款政策。",
      "訂單金額與 SKU 由伺服器目錄決定；請勿嘗試竄改付款參數。同一交易單號僅發放一次權益。",
      "若付款成功但權益未到帳，請保留綠界交易編號並聯繫客服，我們將依伺服器紀錄協助查核。",
    ],
  },
];

export const REBIRTH_GAME_LEGAL_LINKS = [
  { label: "NovaOS 服務條款", href: NOVAOS_LEGAL.terms },
  { label: "隱私權政策", href: NOVAOS_LEGAL.privacy },
  { label: "退款政策", href: NOVAOS_LEGAL.refund },
] as const;

export function hasLocalTermsAck(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return Boolean(localStorage.getItem(TERMS_ACK_STORAGE_KEY));
  } catch {
    return false;
  }
}

export function setLocalTermsAck(iso = new Date().toISOString()): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(TERMS_ACK_STORAGE_KEY, iso);
  } catch {
    /* ignore */
  }
}
