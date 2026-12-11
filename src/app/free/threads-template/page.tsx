import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Download } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { PRODUCTION_URL } from "@/lib/site";

const title = "賣家 Threads 爆文模板包（免費領取）";
const description =
  "Threads 爆文模板、團購主文案、賣家文案。30 個開頭鉤子、10 篇可直接改的範例文、互動問題庫、14 天發文排程表，給團購主、代購、IG 賣家免費下載。";

export const metadata: Metadata = {
  title,
  description,
  keywords: ["Threads 爆文模板", "團購主文案", "賣家文案", "代購文案", "IG 賣家"],
  alternates: {
    canonical: "/free/threads-template",
  },
  openGraph: {
    type: "website",
    locale: "zh_TW",
    url: `${PRODUCTION_URL}/free/threads-template`,
    title,
    description,
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
  robots: {
    index: true,
    follow: true,
  },
};

const ITEMS = [
  { label: "30 個開頭鉤子", detail: "第一行就能用，換成自己的商品與對象。" },
  { label: "10 篇可直接改的範例文", detail: "開團、補貨、規格、結單提醒都能直接改。" },
  { label: "互動問題庫", detail: "文末一次問一題，方便收回覆。" },
  { label: "14 天發文排程表", detail: "每天一篇，避免每天只剩結單提醒。" },
];

export default function ThreadsTemplatePage() {
  return (
    <div className="marketing-site min-h-screen overflow-x-hidden bg-[#05070f] text-slate-100">
      <header className="border-b border-white/10">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-3 px-4">
          <BrandLogo size="sm" href="/" variant="light" />
          <Link
            href="/"
            className="text-sm font-medium text-slate-300 hover:text-white"
          >
            回主站
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pb-16 pt-8 sm:pt-12">
        <p className="text-xs font-semibold tracking-[0.18em] text-cyan-300">
          免費領取 · 不用登入
        </p>
        <h1 className="font-display mt-3 text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
          賣家 Threads 爆文模板包（免費領取）
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
          30 個開頭鉤子、10 篇可直接改的範例文、互動問題庫、14 天發文排程表。給團購主、代購、IG 賣家套用自己的商品，10 分鐘寫完一篇。
        </p>

        <a
          href="/threads-seller-template.md"
          download="threads-seller-template.md"
          className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 px-6 text-sm font-semibold text-slate-950 sm:w-auto"
        >
          <Download className="h-4 w-4" />
          下載 threads-seller-template.md
        </a>
        <p className="mt-2 text-xs text-slate-500">
          永久連結，不用登入即可下載。
        </p>

        <ul className="mt-8 grid gap-3 sm:grid-cols-2">
          {ITEMS.map((item) => (
            <li
              key={item.label}
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
            >
              <p className="font-semibold text-white">{item.label}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-400">
                {item.detail}
              </p>
            </li>
          ))}
        </ul>

        <section className="mt-10 rounded-2xl border border-amber-300/20 bg-amber-400/10 p-5 sm:p-6">
          <p className="text-xs font-semibold tracking-[0.16em] text-amber-200">
            NOVASTORE
          </p>
          <h2 className="font-display mt-2 text-2xl font-semibold text-white">
            團購主收單對帳工具
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-200 sm:text-base">
            買家自己下單回報末五碼，系統幫你比對。免費版就能開始用。
          </p>
          <a
            href="https://novastore-omega.vercel.app"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-300 px-5 text-sm font-semibold text-slate-950 sm:w-auto"
          >
            前往 NovaStore
            <ArrowRight className="h-4 w-4" />
          </a>
        </section>
      </main>
    </div>
  );
}
