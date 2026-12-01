import type { Metadata } from "next";
import Link from "next/link";
import {
  CalcBoomLegalShell,
  LegalSection,
} from "@/components/calculators/CalcBoomLegalShell";
import {
  CALCBOOM_PAYMENT_NOTICE,
  CALCBOOM_PRIVACY_PATH,
  CALCBOOM_TERMS_PATH,
} from "@/lib/calcboom/legal";
import {
  CALCBOOM_OG_IMAGE,
  CALCBOOM_OG_IMAGE_ALT,
  CALCBOOM_PRODUCT,
  CALCBOOM_UNLOCK_PRICE,
} from "@/lib/calcboom/constants";
import { PRODUCTION_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: `${CALCBOOM_PRODUCT.name} 使用條款`,
  description:
    "CalcBoom 算爆它服務性質、免責、付費解鎖、隱私與分享內容規範。",
  alternates: { canonical: CALCBOOM_TERMS_PATH },
  openGraph: {
    url: `${PRODUCTION_URL}${CALCBOOM_TERMS_PATH}`,
    title: `${CALCBOOM_PRODUCT.name} 使用條款`,
    description:
      "試算僅供參考；付費解鎖與資料使用請詳閱本條款與隱私權聲明。",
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

export default function CalcBoomTermsPage() {
  return (
    <CalcBoomLegalShell
      active="terms"
      title={`${CALCBOOM_PRODUCT.name} 使用條款`}
      description="規範您使用 CalcBoom 算爆它（社交算帳與避坑神算）之服務性質、免責範圍、付費解鎖、資料與分享內容相關權利義務。本條款為拓新雲端 NovaOS 主站條款之模組補充；未約定事項適用總站法律中心文件。"
    >
      <LegalSection id="nature" title="1. 服務性質與免責聲明">
        <p>
          {CALCBOOM_PRODUCT.name}（下稱「本模組」）提供網購／代購划算度、副業真實時薪、訂閱隱形成本等
          <strong>估算與資訊整理工具</strong>
          ，並可產生分享圖卡與文案。計算結果來自固定公式與假設條件，會因您輸入的數值、省略的成本項目、市場價格波動與個人使用習慣而與實際情況不同。
        </p>
        <ul>
          <li>
            輸出內容<strong>僅供參考</strong>
            ，不構成財務、投資、稅務、會計、法律或其他專業顧問建議，亦不保證任何交易、副業或訂閱決策之結果。
          </li>
          <li>
            估算模型存在限制（例如未計入稅費、壞帳、平台抽成、時間機會成本或未揭露促銷條件等）；您應自行核對原始帳單、合約與市場資訊。
          </li>
          <li>
            您依據本模組結果所為之任何決定、下單、簽約、投資或停止／繼續經營行為，其風險與盈虧均由您自行承擔。
          </li>
          <li>
            請<strong>勿輸入</strong>
            身分證字號、完整銀行帳號、信用卡號、密碼、生物特徵或其他非本模組所需之敏感個資。
          </li>
        </ul>
        <p>
          一般免責與責任限制亦請參閱總站{" "}
          <Link href="/disclaimer">免責聲明</Link> 與{" "}
          <Link href="/terms">服務條款</Link>。
        </p>
      </LegalSection>

      <LegalSection id="payment" title="2. 付費解鎖、退款與異常處理">
        <ul>
          <li>
            免費功能包含核心評級、1
            條避坑提醒與基礎分享卡；完整解鎖（含敏感度分析、完整避坑建議、行動清單與雲端歷史儲存等）目前標示為一次付清{" "}
            <strong>NT${CALCBOOM_UNLOCK_PRICE}</strong>
            ，實際金額以結帳頁為準。
          </li>
          <li>
            付款一律透過拓新雲端 NovaOS
            <strong>統一綠界（ECPay）金流</strong>
            與訂單流程處理，本模組<strong>不另建獨立金流管道</strong>
            。訂單以 <code className="text-cyan-200">app_code: calcboom</code>{" "}
            記錄於主站統一訂單體系。
          </li>
          <li>
            數位內容／解鎖權益一經綠界回傳成功並完成開通，除法令另有強制規定，或因可歸責於本服務之事由導致核心解鎖功能長時間無法使用且未能於合理期間修復外，
            <strong>原則上不予退款</strong>。
          </li>
          <li>
            若發生重複扣款、金額錯誤等金流異常，請於發現後{" "}
            <strong>7 日內</strong>
            透過總站客服提出，並提供交易編號、付款證明與註冊 Email，我們將依總站{" "}
            <Link href="/refund">付費與退款政策</Link>{" "}
            與綠界／發卡行規範協助處理。
          </li>
          <li>{CALCBOOM_PAYMENT_NOTICE}</li>
        </ul>
      </LegalSection>

      <LegalSection id="privacy" title="3. 隱私與資料使用（摘要）">
        <p>
          詳細說明見{" "}
          <Link href={CALCBOOM_PRIVACY_PATH}>CalcBoom 隱私權聲明</Link> 與總站{" "}
          <Link href="/privacy">隱私權政策</Link>。重點如下：
        </p>
        <ul>
          <li>
            <strong>輸入參數</strong>
            ：商品價、手續費、工時、訂閱費用等試算欄位，主要於您的瀏覽器處理；亦可寫入網址參數或
            sessionStorage 以便登入／付款回跳與分享連結還原狀態。
          </li>
          <li>
            <strong>雲端紀錄</strong>
            ：僅在您登入並完成付費解鎖後，才可能將算帳紀錄寫入 NovaOS
            主資料庫（與您的帳號關聯）；未解鎖不會為了「完整歷史」而強制上傳。
          </li>
          <li>
            <strong>分享連結</strong>
            ：連結可能包含試算數值參數；請勿在參數中放入敏感個資，並注意任何取得連結者都能看到該組數字。
          </li>
          <li>
            帳號驗證沿用 NovaOS 既有 Supabase Auth（含 Google
            OAuth 等）；金流個資由綠界依其規範處理，我們不儲存完整信用卡卡號。
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="ip" title="4. 分享內容與智慧財產權">
        <ul>
          <li>
            本模組介面、文案模板、品牌名稱、Logo、版面配置與程式碼，其智慧財產權歸拓新雲端
            NovaOS 或其權利人所有。
          </li>
          <li>
            您可下載／分享本模組產生之圖卡與文案供個人非商業傳播（例如社群貼文），但不得移除或變造
            NovaOS／CalcBoom 品牌標示以暗示官方背書特定商品或投資報酬。
          </li>
          <li>
            您不得以爬蟲大量擷取、重製為競爭服務、或將輸出結果偽稱為專業簽證報告。
          </li>
          <li>
            您分享內容中若引用第三方商標或商品名稱，相關權利仍屬該權利人；本模組範例資料僅供示範。
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="misc" title="5. 其他">
        <ul>
          <li>
            本條款與總站{" "}
            <Link href="/terms">服務條款</Link>、
            <Link href="/privacy">隱私權政策</Link>、
            <Link href="/refund">付費與退款政策</Link>、
            <Link href="/disclaimer">免責聲明</Link>{" "}
            一併適用；若有衝突，就本模組專屬事項以本頁較具體者為優先，其餘以對使用者保護較有利且不違反強制規定者為準。
          </li>
          <li>
            我們得視營運需要更新本條款；更新後之版本將公布於本頁並調整更新日期，繼續使用即視為知悉相關變更。
          </li>
          <li>
            準據法與管轄：中華民國法律；爭議處理方式依總站服務條款。
          </li>
        </ul>
      </LegalSection>
    </CalcBoomLegalShell>
  );
}
