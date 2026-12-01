"use client";

import Link from "next/link";
import {
  Ghost,
  LayoutGrid,
  ScrollText,
  ShoppingBag,
  Sparkles,
  Swords,
  Trophy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  adFreeDaysRemaining,
  formatBigNumber,
  rebirthGameLoginPath,
  totalAssets,
} from "@/lib/rebirth-game";
import type { LocalSave } from "@/components/rebirth-game/types";
import { GameArtImg } from "@/components/rebirth-game/art/game-art-img";
import {
  GAME_ICONS,
  realmAvatarSrc,
} from "@/components/rebirth-game/art/game-art";
import { cn } from "@/lib/utils";

export type GameTabId =
  | "stage"
  | "growth"
  | "talent"
  | "summon"
  | "board";

const TABS: {
  id: GameTabId;
  label: string;
  short: string;
  icon: typeof Swords;
}[] = [
  { id: "stage", label: "主舞台/打臉", short: "主舞台", icon: Swords },
  { id: "growth", label: "三系養成", short: "養成", icon: LayoutGrid },
  { id: "talent", label: "轉生天賦", short: "天賦", icon: Sparkles },
  { id: "summon", label: "召喚抽卡", short: "召喚", icon: Ghost },
  { id: "board", label: "排行榜", short: "排行", icon: Trophy },
];

export function GameTopBar({
  save,
  totalRate,
  authenticated,
  syncing,
  actionPending,
  onSync,
  onOpenShop,
  onOpenRules,
  onBeforeLogin,
}: {
  save: LocalSave;
  totalRate: number;
  authenticated: boolean;
  syncing: boolean;
  actionPending?: boolean;
  onSync: () => void;
  onOpenShop: () => void;
  onOpenRules: () => void;
  onBeforeLogin?: () => void;
}) {
  const adDays = adFreeDaysRemaining(save.adFreeExpiresAt);
  const loginHref = rebirthGameLoginPath();

  return (
    <header className="rebirth-keep-glow sticky top-0 z-40 border-b border-amber-400/20 bg-[#090d16]/94 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-2 sm:gap-3 sm:px-4">
        <GameArtImg
          src={realmAvatarSrc(save.realmStage)}
          alt={`【${save.title}】立繪`}
          className="h-10 w-8 shrink-0 overflow-hidden rounded-lg border border-amber-400/35 sm:h-11 sm:w-9"
          imgClassName="object-cover object-top"
          fallback={
            <span className="flex h-10 w-8 items-center justify-center rounded-lg bg-amber-400/15 text-[10px] text-amber-100 sm:h-11 sm:w-9">
              {save.realmStage}
            </span>
          }
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="rebirth-title-glow truncate font-display text-base font-bold sm:text-lg">
              重生短劇
            </p>
            <span className="rebirth-realm-badge">【{save.title}】</span>
          </div>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 truncate text-[11px] text-white/55 sm:text-xs">
            <span className="inline-flex items-center gap-0.5">
              <GameArtImg
                src={GAME_ICONS.prestige}
                alt=""
                className="h-3.5 w-3.5"
                fallback={<span>PP</span>}
              />
              {formatBigNumber(save.prestigePoints)}
            </span>
            <span>· 總分 {formatBigNumber(totalAssets(save.state))}</span>
            <span>· +{formatBigNumber(totalRate)}/秒</span>
            <span className="inline-flex items-center gap-0.5">
              ·{" "}
              <GameArtImg
                src={GAME_ICONS.monthCard}
                alt=""
                className="h-3.5 w-3.5"
                fallback={<span>月</span>}
              />
              {adDays > 0 ? `${adDays}天` : "未開"}
            </span>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            asChild
            size="sm"
            variant="outline"
            className="rebirth-touch hidden h-9 gap-1 border-white/15 bg-black/20 px-2 text-white/80 sm:inline-flex"
          >
            <Link href="/">
              <GameArtImg
                src={GAME_ICONS.home}
                alt=""
                className="h-4 w-4"
                fallback={<span>⌂</span>}
              />
              NovaOS
            </Link>
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="rebirth-touch h-9 px-2 text-amber-100/70 hover:bg-amber-400/10 hover:text-amber-100"
            onClick={onOpenRules}
            aria-label="規則"
          >
            <ScrollText className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            className="rebirth-touch h-9 gap-1 bg-violet-500 px-2.5 text-white hover:bg-violet-400"
            disabled={actionPending}
            onClick={onOpenShop}
          >
            <GameArtImg
              src={GAME_ICONS.shop}
              alt=""
              className="h-4 w-4"
              fallback={<ShoppingBag className="h-4 w-4" />}
            />
            <span className="hidden sm:inline">商城</span>
          </Button>
          {!authenticated ? (
            <Button
              asChild
              size="sm"
              className="rebirth-touch h-9 gap-1 bg-amber-400 px-2.5 text-slate-950 hover:bg-amber-300"
            >
              <Link href={loginHref} onClick={() => onBeforeLogin?.()}>
                <GameArtImg
                  src={GAME_ICONS.login}
                  alt=""
                  className="h-4 w-4"
                  fallback={<span>登</span>}
                />
                登入
              </Link>
            </Button>
          ) : (
            <Button
              size="sm"
              variant="secondary"
              className="rebirth-touch h-9 max-w-[9.5rem] gap-1 px-2.5"
              disabled={syncing || actionPending}
              onClick={onSync}
            >
              <GameArtImg
                src={GAME_ICONS.reload}
                alt=""
                className="h-4 w-4 shrink-0"
                fallback={<Sparkles className="h-4 w-4 text-amber-300" />}
              />
              <span className="truncate">
                {syncing ? "同步中…" : "重新載入伺服器存檔"}
              </span>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}

export function GameBottomTabs({
  tab,
  onChange,
}: {
  tab: GameTabId;
  onChange: (tab: GameTabId) => void;
}) {
  return (
    <nav
      className="rebirth-keep-glow sticky bottom-0 z-40 border-t border-amber-400/25 bg-[#090d16]/96 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur"
      aria-label="遊戲分頁"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-5 gap-0.5 px-1 py-1.5 sm:px-3">
        {TABS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              className={cn(
                "rebirth-touch flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-semibold transition sm:text-[11px]",
                active
                  ? "bg-amber-400/15 text-amber-200 shadow-[0_0_18px_rgba(245,158,11,0.25)]"
                  : "text-white/45 hover:bg-white/5 hover:text-white/75"
              )}
            >
              <Icon
                className={cn(
                  "h-5 w-5",
                  active ? "text-amber-300" : "text-white/40"
                )}
              />
              <span className="sm:hidden">{item.short}</span>
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
