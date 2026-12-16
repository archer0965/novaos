import type { NovaModuleId } from "@/lib/novaos";
import { SUBKEEPER_PRODUCT } from "@/lib/subkeeper";

export type ProductCard = {
  id:
    | NovaModuleId
    | "hub"
    | "novashield"
    | "dimension"
    | "subkeeper"
    | "calcboom"
    | "tuofang"
    | "novashift"
    | "xuewubao";
  name: string;
  nameEn: string;
  tagline: string;
  audience: string;
  highlights: string[];
  advantage: string;
  ctaLabel: string;
  href: string;
  external?: boolean;
  badge?: string;
  accent: "cyan" | "amber" | "emerald" | "sky" | "rose";
};

/** Commercial product matrix for the NovaOS brand hub. */
export const PRODUCT_ECOSYSTEM: ProductCard[] = [
  {
    id: "store",
    name: "NovaStore",
    nameEn: "Commerce OS",
    tagline: "3 分鐘建立 IG 專屬獨立賣場與自動對帳",
    audience: "代購主、團購主、IG／LINE 微型賣家",
    highlights: [
      "獨立賣場頁一鍵分享，買家自助瀏覽與下單",
      "ATM 末五碼對帳與一鍵標記",
      "運費／滿額免運與外部導流（賣貨便／蝦皮）",
      "LINE 每日帳務彙整通知",
    ],
    advantage: "把「私訊收單＋手動對帳」變成可規模化的賣場流程",
    ctaLabel: "體驗 NovaStore",
    href: "https://novastore-omega.vercel.app",
    external: true,
    badge: "已獨立產品",
    accent: "amber",
  },
  {
    id: "booking",
    name: "拓脈預約",
    nameEn: "Nova Crest Pulse",
    tagline: "美業與美髮工作室的極速預約官網",
    audience: "美容美甲、美髮沙龍、私人工作室",
    highlights: [
      "防撞期排班與離峰自動折扣",
      "LINE 即時通知",
      "創始店家優惠，開店即可接單",
    ],
    advantage: "減少空檔與重複確認，讓檔期自己排好",
    ctaLabel: "試用拓脈預約",
    href: "https://taiwanbiz.vercel.app",
    external: true,
    badge: "獨立站",
    accent: "cyan",
  },
  {
    id: "novashield",
    name: "Nova商譽寶",
    nameEn: "NovaShield",
    tagline: "門市 5 星商譽防線：Google Maps 好評引導 × LINE 客訴私訊攔截",
    audience: "餐飲咖啡廳、美業沙龍、實體零售與連鎖門市",
    highlights: [
      "4–5 星滿意顧客一鍵導流 Google Maps 留下好評",
      "1–3 星負評一鍵喚起 LINE 官方帳號私訊店長處理（專業版）",
      "多維度自訂評分、品牌 Logo／主題色客製與到期前 3 天續費提醒",
      "免費版 NT$0／專業版 NT$199 月繳或 NT$1,990 年繳（綠界 ECPay 收款）",
    ],
    advantage: "兼顧台灣《公平交易法》與 Google 評論合規，把客訴留在離店前溫柔化解",
    ctaLabel: "進入 Nova商譽寶",
    href: "/novashield",
    external: false,
    badge: "主站整合",
    accent: "sky",
  },
  {
    id: "subkeeper",
    name: SUBKEEPER_PRODUCT.name,
    nameEn: "Personal Subscription Tracker",
    tagline: SUBKEEPER_PRODUCT.tagline,
    audience: "需要掌握月費訂閱、避免忘記扣款的個人用戶",
    highlights: [
      "永久免費使用（無需付費方案）",
      "集中管理所有訂閱項目",
      "續訂提醒與該月費用彙整",
      "讓財務狀況一目了然",
    ],
    advantage: "智慧訂閱管理 × 雲端助手，財務狀況一目了然",
    ctaLabel: `免費使用${SUBKEEPER_PRODUCT.name}`,
    href: SUBKEEPER_PRODUCT.publicHref,
    external: false,
    badge: "永久免費",
    accent: "emerald",
  },
  {
    id: "calcboom",
    name: "CalcBoom 算爆它",
    nameEn: "CalcBoom",
    tagline: "社交算帳與避坑神算：網購代購、副業時薪、訂閱隱形成本",
    audience: "代購黨、副業接案者、訂閱成癮的 Threads／IG 用戶",
    highlights: [
      "三組即時算帳引擎＋評級避坑提醒",
      "Threads 4:5 爆款圖卡一鍵下載",
      "脆風文案一鍵複製",
      "NT$49 即可用同一個 NovaOS 帳號解鎖進階分析與雲端歷史",
    ],
    advantage:
      "算完立刻生成分享圖卡，朋友看完也想算；進階分析與歷史紀錄用同一個 NovaOS 帳號就能開通",
    ctaLabel: "打開算爆它",
    href: "/calcboom",
    external: false,
    badge: "主站模組",
    accent: "amber",
  },
  {
    id: "tuofang",
    name: "拓房帶看通",
    nameEn: "Tuofang Tour",
    tagline: "房仲現場帶看比對 × 議價稅費試算，專屬客戶連結隨帶隨走",
    audience: "房仲業務、加盟店長、門店團隊",
    highlights: [
      "多物件橫向比對與 Google Maps 多點導航",
      "買／賣雙視角議價、新青安與房地合一稅試算",
      "門店 VI、邀請碼、共同管理員權限分級與公版庫",
      "14 天試用；個人版／團隊門店版走綠界定期定額",
    ],
    advantage:
      "現場帶看就能產出專屬客戶連結；用同一個 NovaOS 帳號即可開通進階方案",
    ctaLabel: "打開拓房帶看通",
    href: "https://tuofang-tour.vercel.app",
    external: true,
    badge: "獨立站",
    accent: "emerald",
  },
  {
    id: "novashift",
    name: "拓班 NovaShift",
    nameEn: "NovaShift",
    tagline: "小店技能矩陣自動排班：換班、打卡、勞基法檢核一次搞定",
    audience: "餐飲、美業、零售等小店店長與排班負責人",
    highlights: [
      "免費版／基本版 NT$99／完整版 NT$199（月繳）",
      "技能矩陣、時段需求與自動排班演算法",
      "換班審核、打卡與薪資 CSV 匯出",
      "用同一個 NovaOS 帳號即可開通排班、付款與 LINE 通知",
    ],
    advantage: "把紙本與群組排班收成一套系統，店長用同一個 NovaOS 帳號就能開始",
    ctaLabel: "打開拓班 NovaShift",
    href: "https://nova-shift-ten.vercel.app",
    external: true,
    badge: "NovaOS 旗下",
    accent: "rose",
  },
  {
    id: "xuewubao",
    name: "學務寶",
    nameEn: "XueWuBao",
    tagline: "補習班班務管理：學生、點名、繳費催繳與補課一次掌握",
    audience: "補習班、才藝班主任與教務行政",
    highlights: [
      "免費版／基本版 NT$199／完整版 NT$399（月繳）",
      "班級排課衝突檢查與點名扣堂",
      "繳費提醒、逾期催繳與補課追蹤",
      "用同一個 NovaOS 帳號即可開通班務、付款與 LINE 通知",
    ],
    advantage: "把班務雜事收進同一套工具，用同一個 NovaOS 帳號即可開通",
    ctaLabel: "打開學務寶",
    href: "https://xuewubao.vercel.app",
    external: true,
    badge: "NovaOS 旗下",
    accent: "sky",
  },
  {
    id: "dimension",
    name: "拓維空間",
    nameEn: "NovaDimension",
    tagline: "上傳房間照片，AI 擬真改造動線、採光與風格",
    audience: "屋主、室內設計師、房仲與想先看改造效果的人",
    highlights: [
      "AI 房間改造預覽，先看效果再決定",
      "Credit 計費：用多少付多少，也可選月繳方案",
      "登入後可先體驗 1 次擬真預覽",
    ],
    advantage:
      "把想像中的房間變成可分享的擬真預覽；用同一個 NovaOS 帳號即可開通",
    ctaLabel: "打開拓維空間",
    href: "https://novadimension.vercel.app",
    external: true,
    badge: "獨立站",
    accent: "cyan",
  },
];

export const WHY_CHOOSE_US = [
  {
    title: "資料安全優先",
    body: "身分驗證與資料列層級權限（存取控制）分開設計，賣家只看得到自己的營運資料。",
  },
  {
    title: "極速穩定交付",
    body: "快速載入設計，讓預約頁、賣場與後台在尖峰仍保持流暢。",
  },
  {
    title: "自動化整合能力",
    body: "從對帳、通知到日常帳務彙整，把重複人工作業收斂成可排程的系統流程。",
  },
] as const;
