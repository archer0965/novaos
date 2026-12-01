"use client";

import Link from "next/link";
import { LogIn, ShoppingBag, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  adFreeDaysRemaining,
  formatBigNumber,
  rebirthGameLoginPath,
  totalAssets,
  type TrackId,
} from "@/lib/rebirth-game";
import type { LocalSave } from "@/components/rebirth-game/types";
import { cn } from "@/lib/utils";

export function StatusHud({
  save,
  rates,
  totalRate,
  authenticated,
  syncing,
  actionPending,
  cloudError,
  compactScores = false,
  onSync,
  onOpenShop,
  onBeforeLogin,
}: {
  save: LocalSave;
  rates: Record<TrackId, number> | null;
  totalRate: number;
  authenticated: boolean;
  syncing: boolean;
  actionPending?: boolean;
  cloudError?: string | null;
  compactScores?: boolean;
  onSync: () => void;
  onOpenShop: () => void;
  onBeforeLogin?: () => void;
}) {
  const loginHref = rebirthGameLoginPath();
  const adDays = adFreeDaysRemaining(save.adFreeExpiresAt);
  const scores = [
    {
      key: "wealth",
      label: "神豪",
      value: save.state.wealthAssets,
      rate: rates?.wealth ?? 0,
      glow: "rebirth-glow-gold",
      className: "from-amber-500/25 to-transparent text-amber-100",
    },
    {
      key: "ghost",
      label: "御鬼",
      value: save.state.ghostAssets,
      rate: rates?.ghost ?? 0,
      glow: "rebirth-glow-violet",
      className: "from-violet-500/25 to-transparent text-violet-100",
    },
    {
      key: "beast",
      label: "御獸",
      value: save.state.beastAssets,
      rate: rates?.beast ?? 0,
      glow: "rebirth-glow-crimson",
      className: "from-rose-500/25 to-transparent text-rose-100",
    },
    {
      key: "total",
      label: "總分",
      value: totalAssets(save.state),
      rate: (rates?.wealth ?? 0) + (rates?.ghost ?? 0) + (rates?.beast ?? 0),
      glow: "rebirth-glow-gold",
      className: "from-sky-400/20 to-transparent text-sky-50",
    },
  ] as const;

  return (
    <section className="rebirth-panel-hero rebirth-keep-glow rebirth-glow-violet relative overflow-hidden rounded-2xl bg-[#0e1424]/90 p-3 sm:rounded-3xl sm:p-4">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(245,158,11,0.18),_transparent_45%),radial-gradient(ellipse_at_bottom_left,_rgba(139,92,246,0.16),_transparent_40%)]"
      />
      <div className="relative flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold tracking-[0.16em] text-amber-300/90">
            NOVAOS · 重生短劇放置遊戲
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <h1 className="rebirth-title-glow break-words font-display text-xl font-bold tracking-tight sm:text-2xl md:text-3xl">
              萬界打臉現場
            </h1>
            <span className="rebirth-realm-badge">【{save.title}】</span>
          </div>
          <p className="mt-1 truncate text-xs text-white/60 sm:text-sm">
            {save.displayName}
            {" · 境界 "}
            {save.realmStage}/5
            {save.seasonPassActive ? " · 通行證" : ""}
            {" · PP "}
            {formatBigNumber(save.prestigePoints)}
            {" · +"}
            {formatBigNumber(totalRate)}/秒
          </p>
        </div>

        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:justify-end">
          <Button
            asChild
            variant="outline"
            size="sm"
            className="rebirth-touch border-amber-400/30 bg-black/20 text-amber-50 hover:bg-amber-400/10 hover:text-amber-50"
          >
            <Link href="/">
              <span className="sm:hidden">回首頁</span>
              <span className="hidden sm:inline">返回 NovaOS</span>
            </Link>
          </Button>
          {!authenticated ? (
            <Button
              asChild
              size="sm"
              className="rebirth-touch gap-1.5 bg-amber-400 text-slate-950 hover:bg-amber-300"
            >
              <Link
                href={loginHref}
                onClick={() => {
                  onBeforeLogin?.();
                }}
              >
                <LogIn className="h-3.5 w-3.5 shrink-0" />
                快速登入
              </Link>
            </Button>
          ) : (
            <Button
              size="sm"
              className="rebirth-touch gap-1.5 bg-violet-500 text-white hover:bg-violet-400"
              disabled={actionPending}
              onClick={onOpenShop}
            >
              <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
              商城
            </Button>
          )}
          {!authenticated ? (
            <Button
              size="sm"
              className="rebirth-touch col-span-2 gap-1.5 bg-violet-500 text-white hover:bg-violet-400 sm:col-span-1"
              disabled={actionPending}
              onClick={onOpenShop}
            >
              <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
              商城
            </Button>
          ) : (
            <Button
              size="sm"
              variant="secondary"
              className="rebirth-touch col-span-2 gap-1.5 border border-white/10 bg-white/10 text-white sm:col-span-1"
              disabled={syncing || actionPending}
              onClick={onSync}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-300" />
              <span className="truncate">
                {syncing ? "同步中…" : "重新載入伺服器存檔"}
              </span>
            </Button>
          )}
        </div>
      </div>

      <div className="rebirth-tab-strip relative mt-2.5 gap-1.5 text-[11px] text-white/70 sm:mt-3 sm:text-xs">
        <Pill>轉生 {save.prestigeCount} 次</Pill>
        <Pill>月卡 {adDays > 0 ? `${adDays} 天` : "未開通"}</Pill>
        <Pill>{authenticated ? "已登入" : "訪客試玩"}</Pill>
      </div>

      {cloudError ? (
        <div className="relative mt-2.5 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-xs leading-relaxed text-rose-100">
          <p className="font-medium">雲端同步／動作異常（本機仍可玩）</p>
          <p className="mt-0.5 break-words opacity-90">{cloudError}</p>
        </div>
      ) : null}

      <div className="relative mt-2.5 grid grid-cols-2 gap-1.5 sm:mt-3 sm:gap-2 lg:grid-cols-4">
        {scores.map((item) => (
          <div
            key={item.key}
            className={cn(
              "rounded-xl bg-gradient-to-br p-2 sm:rounded-2xl sm:p-3",
              item.glow,
              compactScores ? "min-h-0" : "rebirth-score-card",
              item.className
            )}
          >
            <p className="text-[10px] uppercase tracking-wide text-white/55 sm:text-[11px]">
              {item.label}
            </p>
            <p
              className={cn(
                "mt-0.5 font-display font-semibold tabular-nums text-white",
                compactScores ? "text-base sm:text-lg" : "text-lg sm:text-xl"
              )}
            >
              {formatBigNumber(item.value)}
            </p>
            <p className="mt-0.5 text-[10px] tabular-nums text-white/50 sm:text-[11px]">
              +{formatBigNumber(item.rate)}/秒
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex shrink-0 whitespace-nowrap rounded-full border border-amber-400/20 bg-black/25 px-2 py-0.5 text-amber-100/80 sm:px-2.5 sm:py-1">
      {children}
    </span>
  );
}
