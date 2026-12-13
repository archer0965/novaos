"use client";

import { useEffect, useState } from "react";
import {
  HAS_REAL_DATA_KEY,
  SHOW_DEMO_DATA_KEY,
} from "@/lib/novashield/demoShowcase";

export default function DemoDataToggle({ hasRealData = false }: { hasRealData?: boolean }) {
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    setEnabled(window.localStorage.getItem(SHOW_DEMO_DATA_KEY) !== "false");
    if (hasRealData) {
      window.localStorage.setItem(HAS_REAL_DATA_KEY, "true");
    } else {
      window.localStorage.removeItem(HAS_REAL_DATA_KEY);
    }
  }, [hasRealData]);

  const toggle = (next: boolean) => {
    setEnabled(next);
    window.localStorage.setItem(SHOW_DEMO_DATA_KEY, String(next));
  };

  return (
    <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="font-semibold text-slate-900">顯示範例資料</h3>
          <p className="mt-1 text-sm text-slate-500">
            控制商譽寶頁面的示範資料區塊，預設開啟；偵測到真實店家數據後將自動隱藏。
          </p>
          {hasRealData ? (
            <p className="mt-2 text-sm font-medium text-emerald-600">已偵測到真實數據，示範資料將自動隱藏。</p>
          ) : null}
        </div>
        <label className="flex shrink-0 cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
          <input type="checkbox" checked={enabled} onChange={(event) => toggle(event.target.checked)} className="h-5 w-5 accent-amber-500" />
          {enabled ? "開啟" : "關閉"}
        </label>
      </div>
    </section>
  );
}
