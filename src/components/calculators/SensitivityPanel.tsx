"use client";

import type { SensitivityReport } from "@/lib/calcboom/sensitivity";

export function SensitivityPanel({ report }: { report: SensitivityReport }) {
  return (
    <div className="rounded-3xl border border-cyan-300/20 bg-cyan-400/5 p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-wider text-cyan-300/90">
            解鎖內容・變數敏感度
          </p>
          <h3 className="mt-1 text-base font-bold text-white">
            輸入上下浮動時的損益臨界
          </h3>
        </div>
      </div>

      <p className="mt-3 rounded-2xl border border-white/10 bg-black/25 px-3 py-3 text-sm text-cyan-50">
        {report.threshold}
      </p>

      <div className="mt-4 space-y-3">
        {report.rows.map((row) => (
          <div
            key={row.label}
            className="rounded-2xl border border-white/10 bg-black/20 px-3 py-3"
          >
            <p className="text-sm font-semibold text-white">{row.label}</p>
            <dl className="mt-2 space-y-1 text-xs leading-relaxed text-slate-300">
              <div>
                <dt className="inline text-slate-500">基準：</dt>
                <dd className="inline"> {row.baseline}</dd>
              </div>
              <div>
                <dt className="inline text-rose-300/90">下行：</dt>
                <dd className="inline"> {row.downside}</dd>
              </div>
              <div>
                <dt className="inline text-emerald-300/90">上行：</dt>
                <dd className="inline"> {row.upside}</dd>
              </div>
            </dl>
            <p className="mt-2 text-xs text-slate-400">{row.insight}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
