"use client";

import { useEffect, useState } from "react";
import { ProductPanelHeader } from "@/components/master-admin/product-panel";
import { ADMIN_PRODUCTS } from "@/lib/master-admin/nav";
import type { OverviewKpis } from "@/lib/master-admin/overview";
import type { RemoteStatsSnapshot } from "@/lib/master-admin/remote-stats";
import { cn } from "@/lib/utils";

function formatWhen(iso: string | null | undefined) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("zh-TW", { timeZone: "Asia/Taipei" });
  } catch {
    return iso;
  }
}

function formatTwd(n: number) {
  return `NT$ ${Math.round(n).toLocaleString("zh-TW")}`;
}

export function RemoteProductPanel({
  productId,
}: {
  productId: "novashift" | "xuewubao";
}) {
  const product = ADMIN_PRODUCTS.find((p) => p.id === productId)!;
  const [snap, setSnap] = useState<RemoteStatsSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/admin/console/overview", {
          cache: "no-store",
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "載入失敗");
        if (cancelled) return;
        const kpis = json.kpis as OverviewKpis;
        setSnap(productId === "novashift" ? kpis.novashift : kpis.xuewubao);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "載入失敗");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [productId]);

  const pricing = snap?.product?.pricingTWDperMonth;
  const stats = snap?.stats;

  return (
    <div>
      <ProductPanelHeader
        product={product}
        title={`${product.short}遠端監看`}
        subtitle="透過 NOVAOS_API_KEY 向產品站 /api/admin/stats 拉取；失敗不影響其他產品"
      />

      {error ? (
        <p className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </p>
      ) : null}

      <div
        className={cn(
          "rounded-2xl border border-white/10 bg-white/[0.03] p-5",
          snap?.status === "error" && "border-rose-500/30",
          snap?.status === "empty" && "border-amber-400/25"
        )}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-white">
              {snap?.product?.name || product.label}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {snap?.product?.brand || "拓新雲端 NovaOS"} ·{" "}
              {snap?.product?.url || product.publicUrl}
            </p>
          </div>
          <span
            className={cn(
              "rounded-md px-2 py-1 text-[11px] font-medium",
              snap?.status === "ok" && "bg-emerald-500/15 text-emerald-200",
              snap?.status === "empty" && "bg-amber-500/15 text-amber-100",
              snap?.status === "error" && "bg-rose-500/15 text-rose-200",
              snap?.status === "unconfigured" && "bg-rose-500/15 text-rose-200",
              !snap && "bg-white/5 text-slate-400"
            )}
          >
            {loading
              ? "載入中"
              : snap?.status === "ok"
                ? "已同步"
                : snap?.status === "empty"
                  ? "尚無同步數據"
                  : snap?.status === "unconfigured"
                    ? "金鑰未設定"
                    : "錯誤"}
          </span>
        </div>

        {pricing ? (
          <p className="mt-4 text-xs text-slate-400">
            產品註冊定價：{" "}
            {Object.entries(pricing)
              .map(([k, v]) => `${k} ${v === 0 ? "免費" : formatTwd(v)}`)
              .join("／")}
          </p>
        ) : null}

        {snap?.status === "error" || snap?.status === "unconfigured" ? (
          <div className="mt-4 rounded-xl border border-rose-500/20 bg-rose-500/5 px-3 py-3 text-sm text-rose-100">
            <p>{snap.error || "抓取失敗"}</p>
            <p className="mt-1 text-xs text-rose-200/70">
              最後成功：{formatWhen(snap.lastSuccessAt)}
            </p>
          </div>
        ) : null}

        {snap?.status === "empty" || (!stats && snap?.status === "ok") ? (
          <div className="mt-4 rounded-xl border border-amber-400/20 bg-amber-500/5 px-3 py-3 text-sm text-amber-50">
            <p>尚無同步數據</p>
            <p className="mt-1 text-xs text-amber-100/70">
              {snap.note ||
                "產品站管理者登入後會把本機統計 POST 到 /api/admin/stats"}
            </p>
          </div>
        ) : null}

        {stats ? (
          <dl className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(stats).map(([key, value]) => (
              <div
                key={key}
                className="rounded-xl border border-white/5 bg-black/20 px-3 py-2"
              >
                <dt className="text-[11px] uppercase tracking-wide text-slate-500">
                  {key}
                </dt>
                <dd className="mt-1 text-sm font-medium tabular-nums text-slate-100">
                  {typeof value === "number"
                    ? key.toLowerCase().includes("amount")
                      ? formatTwd(value)
                      : value.toLocaleString("zh-TW")
                    : String(value)}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}

        <div className="mt-5 space-y-1 text-xs text-slate-500">
          <p>來源：{snap?.source || "—"}</p>
          <p>同步時間：{formatWhen(snap?.syncedAt)}</p>
          <p>產生時間：{formatWhen(snap?.generatedAt)}</p>
          {typeof snap?.estimatedMrr === "number" ? (
            <p>估測 MRR：{formatTwd(snap.estimatedMrr)}</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
