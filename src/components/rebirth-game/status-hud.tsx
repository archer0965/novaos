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
  onSync: () => void;
  onOpenShop: () => void;
  /** 導向登入前先寫入本地進度，避免訪客存檔遺失 */
  onBeforeLogin?: () => void;
}) {
  const loginHref = rebirthGameLoginPath();
  const adDays = adFreeDaysRemaining(save.adFreeExpiresAt);
  const scores = [
    {
      key: "wealth",
      label: "神豪資產",
      value: save.state.wealthAssets,
      rate: rates?.wealth ?? 0,
      className: "from-amber-500/20 to-transparent text-amber-100",
    },
    {
      key: "ghost",
      label: "御鬼戰力",
      value: save.state.ghostAssets,
      rate: rates?.ghost ?? 0,
      className: "from-cyan-500/20 to-transparent text-cyan-100",
    },
    {
      key: "beast",
      label: "御獸評分",
      value: save.state.beastAssets,
      rate: rates?.beast ?? 0,
      className: "from-rose-500/20 to-transparent text-rose-100",
    },
    {
      key: "total",
      label: "綜合總分",
      value: totalAssets(save.state),
      rate: (rates?.wealth ?? 0) + (rates?.ghost ?? 0) + (rates?.beast ?? 0),
      className: "from-sky-400/20 to-transparent text-sky-50",
    },
  ] as const;

  return (
    <section className="rebirth-panel-hero relative overflow-hidden rounded-2xl border border-white/10 bg-[#0b1224]/90 p-3 shadow-[0_20px_60px_rgba(2,8,23,0.45)] sm:rounded-3xl sm:p-4 md:p-5">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(251,191,36,0.14),_transparent_45%),radial-gradient(ellipse_at_bottom_left,_rgba(14,165,233,0.12),_transparent_40%)]"
      />
      <div className="relative flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium tracking-wide text-amber-200/90 sm:text-xs">
            拓新雲端 NovaOS · 重生短劇放置遊戲
          </p>
          <h1 className="mt-1 break-words font-display text-xl font-semibold tracking-tight text-white sm:text-2xl md:text-3xl">
            {save.title}
            <span className="ml-2 inline-block text-sm font-medium text-white/55 sm:text-base">
              境界 {save.realmStage}/5
            </span>
          </h1>
          <p className="mt-1 truncate text-sm text-white/60">
            {save.displayName}
            {save.seasonPassActive ? " · 萬界通行證啟用中" : ""}
          </p>
        </div>

        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:justify-end">
          <Button
            asChild
            variant="outline"
            size="sm"
            className="rebirth-touch border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white"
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
              className="rebirth-touch gap-1.5 bg-sky-500 text-white hover:bg-sky-400"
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
              className="rebirth-touch col-span-2 gap-1.5 bg-sky-500 text-white hover:bg-sky-400 sm:col-span-1"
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
              className="rebirth-touch col-span-2 gap-1.5 sm:col-span-1"
              disabled={syncing || actionPending}
              onClick={onSync}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {syncing ? (
                  "同步中…"
                ) : (
                  <>
                    <span className="sm:hidden">重新載入</span>
                    <span className="hidden sm:inline">重新載入伺服器存檔</span>
                  </>
                )}
              </span>
            </Button>
          )}
        </div>
      </div>

      <div className="rebirth-tab-strip relative mt-3 gap-2 text-xs text-white/75 sm:mt-4 sm:flex-wrap sm:overflow-visible">
        <Pill>轉生點 PP {formatBigNumber(save.prestigePoints)}</Pill>
        <Pill>轉生次數 {save.prestigeCount}</Pill>
        <Pill>月卡剩餘 {adDays > 0 ? `${adDays} 天` : "未開通"}</Pill>
        <Pill>
          {authenticated ? "已登入 · 可上榜／購買" : "訪客試玩 · 購買需登入"}
        </Pill>
        <Pill>總產出 +{formatBigNumber(totalRate)}/秒</Pill>
      </div>

      <div className="relative mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4 sm:mt-4">
        {scores.map((item) => (
          <div
            key={item.key}
            className={cn(
              "rebirth-score-card rounded-2xl border border-white/10 bg-gradient-to-br p-3",
              item.className
            )}
          >
            <p className="text-[11px] uppercase tracking-wide text-white/55">
              {item.label}
            </p>
            <p className="mt-1 font-display text-lg font-semibold tabular-nums text-white sm:text-xl">
              {formatBigNumber(item.value)}
            </p>
            <p className="mt-1 text-[11px] tabular-nums text-white/50">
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
    <span className="inline-flex shrink-0 whitespace-nowrap rounded-full border border-white/10 bg-white/5 px-2.5 py-1">
      {children}
    </span>
  );
}
