"use client";

import { Loader2 } from "lucide-react";
import { GlobalNavbar } from "@/components/global-nav";
import { SiteFooter } from "@/components/site-footer";
import { EventLogWall } from "@/components/rebirth-game/event-log-wall";
import { GrowthPanels } from "@/components/rebirth-game/growth-panels";
import { LeaderboardPanel } from "@/components/rebirth-game/leaderboard-panel";
import { ShopModal } from "@/components/rebirth-game/shop-modal";
import { StatusHud } from "@/components/rebirth-game/status-hud";
import { useRebirthGame } from "@/components/rebirth-game/use-rebirth-game";
import { isAdFreeActive } from "@/lib/rebirth-game";

export function RebirthGameClient({
  initialUserId,
  initialDisplayName,
}: {
  initialUserId: string | null;
  initialDisplayName: string | null;
}) {
  const game = useRebirthGame({ initialUserId, initialDisplayName });

  if (!game.save || !game.rates) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#05070f]">
        <Loader2 className="h-6 w-6 animate-spin text-amber-300" />
      </div>
    );
  }

  return (
    <div className="marketing-site flex min-h-screen flex-col bg-[#05070f] text-slate-100">
      <GlobalNavbar
        variant="app"
        showAuthLinks={!game.authenticated}
        className="border-white/10 bg-[#070d1c]/90 text-white backdrop-blur"
      />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-5 px-4 py-5 md:py-8">
        <StatusHud
          save={game.save}
          rates={game.rates}
          authenticated={game.authenticated}
          syncing={game.syncing}
          onSync={() => void game.syncToCloud()}
          onOpenShop={() => game.setShopOpen(true)}
        />

        <EventLogWall
          events={game.events}
          floats={game.floats}
          freeBoostsLeft={game.freeBoostsLeft}
          seasonPassBoosts={game.save.state.seasonPassBoosts}
          adFreeActive={isAdFreeActive(game.save.adFreeExpiresAt)}
          onTrigger={game.onTrigger}
          onBoost={game.onBoost}
          onDoubleClaim={game.onDoubleClaim}
        />

        <GrowthPanels
          save={game.save}
          rates={game.rates}
          breakthrough={game.breakthrough}
          prestigePreview={game.prestigePreview}
          breakthroughList={game.breakthroughList}
          onUpgrade={game.upgrade}
          onBreakthrough={game.onBreakthrough}
          onPrestige={game.onPrestige}
          onTalent={game.onTalent}
        />

        <LeaderboardPanel
          userId={game.userId}
          authenticated={game.authenticated}
        />
      </main>

      <div className="border-t border-white/10 bg-[#070d1c]">
        <SiteFooter />
      </div>

      <ShopModal
        open={game.shopOpen}
        onClose={() => game.setShopOpen(false)}
        save={game.save}
        authenticated={game.authenticated}
        buying={game.buying}
        onBuy={(sku, amount) => void game.buy(sku, amount)}
      />
    </div>
  );
}
