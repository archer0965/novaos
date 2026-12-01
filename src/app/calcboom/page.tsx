import type { Metadata } from "next";
import { Suspense } from "react";
import { CalcBoomApp } from "@/components/calculators/CalcBoomApp";
import { CalcBoomLegalFooter } from "@/components/calculators/CalcBoomLegalFooter";
import { NovaOSHeader } from "@/components/novaos/NovaOSHeader";
import { SiteFooter } from "@/components/site-footer";
import {
  CALCBOOM_BASE_PATH,
  CALCBOOM_OG_IMAGE,
  CALCBOOM_OG_IMAGE_ALT,
  CALCBOOM_PRODUCT,
} from "@/lib/calcboom/constants";
import { PRODUCTION_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

const PAGE_TITLE = `${CALCBOOM_PRODUCT.name}｜社交算帳與避坑神算`;
const PAGE_DESC =
  "這筆 OG／分期，到底有沒有虧？CalcBoom 一鍵算出真實入手價與隱藏陷阱，並生出 Threads 脆分享卡。";

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESC,
  alternates: { canonical: CALCBOOM_BASE_PATH },
  openGraph: {
    type: "website",
    locale: "zh_TW",
    url: `${PRODUCTION_URL}${CALCBOOM_BASE_PATH}`,
    siteName: "拓新雲端 NovaOS",
    title: PAGE_TITLE,
    description: PAGE_DESC,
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
    title: PAGE_TITLE,
    description: PAGE_DESC,
    images: [CALCBOOM_OG_IMAGE],
  },
  keywords: [
    "CalcBoom",
    "算爆它",
    "代購划算",
    "真實時薪",
    "訂閱成本",
    "分期陷阱",
    "Threads 圖卡",
    "NovaOS",
  ],
};

function CalcBoomFallback() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 text-slate-400">
      載入算爆它…
    </div>
  );
}

export default function CalcBoomPage() {
  return (
    <div className="marketing-site min-h-screen bg-[#05070f] text-slate-50">
      <Suspense
        fallback={
          <header className="sticky top-0 z-40 h-14 border-b border-white/10 bg-[#070b16]/85" />
        }
      >
        <NovaOSHeader activeApp="calcboom" variant="calcboom" showAuthLinks />
      </Suspense>
      <main>
        <Suspense fallback={<CalcBoomFallback />}>
          <CalcBoomApp />
        </Suspense>
      </main>
      <CalcBoomLegalFooter />
      <div className="border-t border-white/10 bg-[#05070f]">
        <SiteFooter />
      </div>
    </div>
  );
}
