import type { Metadata } from "next";
import Link from "next/link";
import {
  CalcBoomLegalShell,
  LegalSection,
} from "@/components/calculators/CalcBoomLegalShell";
import {
  CALCBOOM_PRIVACY_PATH,
  CALCBOOM_TERMS_PATH,
} from "@/lib/calcboom/legal";
import {
  CALCBOOM_OG_IMAGE,
  CALCBOOM_OG_IMAGE_ALT,
  CALCBOOM_PRODUCT,
} from "@/lib/calcboom/constants";
import { PRODUCTION_URL, siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: `${CALCBOOM_PRODUCT.name} 隱私權聲明`,
  description:
    "CalcBoom 算爆它如何處理試算參數、雲端紀錄、分享連結與帳號／金流相關資料。",
  alternates: { canonical: CALCBOOM_PRIVACY_PATH },
  openGraph: {
    url: `${PRODUCTION_URL}${CALCBOOM_PRIVACY_PATH}`,
    title: `${CALCBOOM_PRODUCT.name} 隱私權聲明`,
    description:
      "說明輸入參數、紀錄儲存、分享連結與 NovaOS 統一帳號／金流之資料使用方式。",
    images: [
      {
        url: CALCBOOM_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: CALCBOOM_OG_IMAGE_ALT,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    images: [CALCBOOM_OG_IMAGE],
  },
};

export default function CalcBoomPrivacyPage() {
  return (
    <CalcBoomLegalShell
      active="privacy"
      title={`${CALCBOOM_PRODUCT.name} 隱私權聲明`}
      description={`本聲明說明 ${CALCBOOM_PRODUCT.name} 在拓新雲端 NovaOS 架構下如何蒐集、處理與利用相關資料，並補充總站隱私權政策。若有衝突，以對當事人保護較有利者為優先。`}
    >
      <LegalSection id="scope" title="1. 適用範圍">
        <p>
          本聲明適用於您透過 {PRODUCTION_URL.replace("https://", "")}
          /calcboom
          及其相關 API、分享連結與付費解鎖流程使用本模組時之資料處理。帳號體系、金流與客服等共通事項，另受總站{" "}
          <Link href="/privacy">隱私權政策</Link> 拘束。
        </p>
      </LegalSection>

      <LegalSection id="inputs" title="2. 試算輸入參數">
        <ul>
          <li>
            您輸入之價格、費率、工時、訂閱金額等<strong>商業／行為假設數值</strong>
            ，原則上於瀏覽器端即時計算。
          </li>
          <li>
            為支援登入與付款後回跳不丟失狀態，上述參數可能暫存於{" "}
            <strong>sessionStorage</strong>，並同步至網址查詢參數（query
            string）。關閉分頁或清除網站資料後，本地暫存可能消失。
          </li>
          <li>
            請勿在輸入欄或網址參數中填寫身分證字號、完整銀行帳號、信用卡資料、密碼等敏感個資；本模組設計上亦不需要此類資料。
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="records" title="3. 雲端紀錄與解鎖狀態">
        <ul>
          <li>
            當您以 NovaOS 帳號登入並完成付費解鎖後，系統可能將算帳紀錄（計算類型、輸入快照、輸出結果、評級等）寫入主站資料庫，供您日後查看歷史。
          </li>
          <li>
            解鎖狀態與訂單資訊（含綠界交易編號、金額、app_code）會與您的帳號關聯，用於權益核對與客服／異常查詢。
          </li>
          <li>
            未登入或未解鎖時，不會為了「完整歷史儲存」而強制上傳您的試算內容；免費試算仍可在本機完成。
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="share" title="4. 分享連結與圖卡">
        <ul>
          <li>
            「複製分享連結」會產生帶有試算參數的 URL；任何取得該連結的人都能還原該組數字並自行重算。
          </li>
          <li>
            下載之 PNG 圖卡與脆風文案可能包含評級、金額與避坑句子；一經您自行發布至第三方平台（如
            Threads），該平台之隱私政策另行適用。
          </li>
          <li>
            請勿在分享內容中加入可識別個人身分之敏感資訊。
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="auth-pay" title="5. 帳號驗證與金流資料">
        <ul>
          <li>
            登入沿用 NovaOS 既有 Supabase Auth（含 Email／Google OAuth
            等），相關識別與工作階段 Cookie 依總站機制處理。
          </li>
          <li>
            付費解鎖透過綠界科技（ECPay）處理；卡片等付款資料由金流業者依其規範蒐集，我們不儲存完整信用卡卡號。
          </li>
          <li>
            客服處理爭議時，可能需核對註冊 Email、訂單編號與付款證明。
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="rights" title="6. 當事人權利與聯絡">
        <p>
          您得依《個人資料保護法》就總站所持有之個人資料行使查詢、閱覽、製給複製本、補充更正、停止蒐集處理利用或刪除等權利（法令另有規定者除外）。請透過{" "}
          <a href={`mailto:${siteConfig.supportEmail}`}>
            {siteConfig.supportEmail}
          </a>{" "}
          或總站{" "}
          <Link href="/contact">聯絡我們</Link> 提出。
        </p>
        <p>
          使用本模組前亦請閱讀{" "}
          <Link href={CALCBOOM_TERMS_PATH}>使用條款</Link>。
        </p>
      </LegalSection>
    </CalcBoomLegalShell>
  );
}
