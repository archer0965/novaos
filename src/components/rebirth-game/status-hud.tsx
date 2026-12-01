"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { LogIn, ShoppingBag, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  adFreeDaysRemaining,
  formatBigNumber,
  rebirthGameLoginPath,
  type TrackId,
} from "@/lib/rebirth-game";
import type { LocalSave } from "@/components/rebirth-game/types";
import { GameArtImg } from "@/components/rebirth-game/art/game-art-img";
import {
  GAME_BACKGROUNDS,
  GAME_ICONS,
  realmAvatarSrc,
} from "@/components/rebirth-game/art/game-art";
import { ScoreCardsStrip } from "@/components/rebirth-game/score-cards-strip";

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

  return (
    <section className="rebirth-panel-hero rebirth-keep-glow rebirth-glow-violet relative overflow-hidden rounded-2xl p-3 sm:rounded-3xl sm:p-4">
      <GameArtImg
        src={GAME_BACKGROUNDS.hudPanel}
        alt=""
        className="pointer-events-none absolute inset-0 h-full w-full"
        imgClassName="object-cover"
        fallback={
          <span className="absolute inset-0 bg-[#0e1424]/90" aria-hidden />
        }
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(245,158,11,0.18),_transparent_45%),radial-gradient(ellipse_at_bottom_left,_rgba(139,92,246,0.16),_transparent_40%)]"
      />
      <div className="relative flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <GameArtImg
            src={realmAvatarSrc(save.realmStage)}
            alt={`境界立繪 ${save.title}`}
            className="h-16 w-12 shrink-0 overflow-hidden rounded-xl border border-amber-400/30 shadow-lg sm:h-20 sm:w-14"
            imgClassName="object-cover object-top"
            fallback={
              <span className="flex h-16 w-12 items-center justify-center rounded-xl bg-amber-400/20 text-[10px] text-amber-100 sm:h-20 sm:w-14">
                {save.realmStage}/5
              </span>
            }
          />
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
        </div>

        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:justify-end">
          <Button
            asChild
            variant="outline"
            size="sm"
            className="rebirth-touch gap-1.5 border-amber-400/30 bg-black/20 text-amber-50 hover:bg-amber-400/10 hover:text-amber-50"
          >
            <Link href="/">
              <GameArtImg
                src={GAME_ICONS.home}
                alt=""
                className="h-4 w-4 shrink-0"
                fallback={<span className="text-[10px]">⌂</span>}
              />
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
                <GameArtImg
                  src={GAME_ICONS.login}
                  alt=""
                  className="h-4 w-4 shrink-0"
                  fallback={<LogIn className="h-3.5 w-3.5" />}
                />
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
              <GameArtImg
                src={GAME_ICONS.shop}
                alt=""
                className="h-4 w-4 shrink-0"
                fallback={<ShoppingBag className="h-3.5 w-3.5" />}
              />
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
              <GameArtImg
                src={GAME_ICONS.shop}
                alt=""
                className="h-4 w-4 shrink-0"
                fallback={<ShoppingBag className="h-3.5 w-3.5" />}
              />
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
              <GameArtImg
                src={GAME_ICONS.reload}
                alt=""
                className="h-4 w-4 shrink-0"
                fallback={<Sparkles className="h-3.5 w-3.5 text-amber-300" />}
              />
              <span className="truncate">
                {syncing ? "同步中…" : "重新載入伺服器存檔"}
              </span>
            </Button>
          )}
        </div>
      </div>

      <div className="rebirth-tab-strip relative mt-2.5 gap-1.5 text-[11px] text-white/70 sm:mt-3 sm:text-xs">
        <Pill
          icon={
            <GameArtImg
              src={GAME_ICONS.prestige}
              alt=""
              className="h-3.5 w-3.5"
              fallback={<span>✦</span>}
            />
          }
        >
          轉生點 PP {formatBigNumber(save.prestigePoints)} · 轉生{" "}
          {save.prestigeCount} 次
        </Pill>
        <Pill
          icon={
            <GameArtImg
              src={GAME_ICONS.monthCard}
              alt=""
              className="h-3.5 w-3.5"
              fallback={<span>月</span>}
            />
          }
        >
          月卡剩餘 {adDays > 0 ? `${adDays} 天` : "未開通"}
        </Pill>
        <Pill>{authenticated ? "已登入 · 可上榜／購買" : "訪客試玩"}</Pill>
      </div>

      {cloudError ? (
        <div className="relative mt-2.5 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-xs leading-relaxed text-rose-100">
          <p className="font-medium">雲端同步／動作異常（本機仍可玩）</p>
          <p className="mt-0.5 break-words opacity-90">{cloudError}</p>
        </div>
      ) : null}

      <div className="relative mt-2.5 sm:mt-3">
        <ScoreCardsStrip
          save={save}
          rates={rates}
          compact={compactScores}
        />
      </div>
    </section>
  );
}

function Pill({
  children,
  icon,
}: {
  children: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-amber-400/20 bg-black/25 px-2 py-0.5 text-amber-100/80 sm:px-2.5 sm:py-1">
      {icon}
      {children}
    </span>
  );
}
