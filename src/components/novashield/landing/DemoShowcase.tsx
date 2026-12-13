"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  DEMO_STORES,
  HAS_REAL_DATA_KEY,
  SHOW_DEMO_DATA_KEY,
} from "@/lib/novashield/demoShowcase";

export default function DemoShowcase() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const sync = () => {
      const showDemo = window.localStorage.getItem(SHOW_DEMO_DATA_KEY);
      const hasRealData = window.localStorage.getItem(HAS_REAL_DATA_KEY);
      setVisible(showDemo !== "false" && hasRealData !== "true");
    };
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  if (!visible) return null;

  return (
    <section id="demo-showcase" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="text-center">
        <p className="text-sm font-semibold tracking-widest text-amber-600">示範資料</p>
        <h2 className="mt-2 text-3xl font-bold text-slate-900">看看範例店家使用商譽寶後的變化</h2>
        <p className="mx-auto mt-3 max-w-2xl text-slate-600">
          以下三家為範例情境，呈現評分、新增評論、攔截負評與好評關鍵字的呈現方式。
        </p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {DEMO_STORES.map((store) => (
          <article key={store.name} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{store.name}</h3>
                <p className="text-sm text-slate-500">{store.category}</p>
              </div>
              <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-700">範例</span>
            </div>
            <p className="mt-5 text-sm text-slate-500">評分</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {store.ratingBefore.toFixed(1)} <span className="text-amber-500">→</span> {store.ratingAfter.toFixed(1)}
            </p>
            <dl className="mt-5 grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-slate-50 p-3">
                <dt className="text-xs text-slate-500">新增評論</dt>
                <dd className="mt-1 font-bold text-slate-900">{store.newReviews} 則</dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <dt className="text-xs text-slate-500">攔截負評</dt>
                <dd className="mt-1 font-bold text-slate-900">{store.interceptedNegative} 則</dd>
              </div>
            </dl>
            <p className="mt-5 text-sm font-medium text-slate-700">好評關鍵字</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {store.keywords.map((keyword) => (
                <span key={keyword} className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                  {keyword}
                </span>
              ))}
            </div>
          </article>
        ))}
      </div>
      <div className="mt-10 text-center">
        <Link href="/novashield/admin?shop=shop-free" className="inline-block rounded-full bg-amber-500 px-8 py-3 font-semibold text-white transition hover:bg-amber-600">
          免費試用 14 天
        </Link>
        <p className="mt-4 text-xs text-slate-500">以上為功能示範，數據為範例情境</p>
      </div>
    </section>
  );
}
