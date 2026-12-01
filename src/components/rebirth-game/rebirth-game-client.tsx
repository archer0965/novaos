"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { GlobalNavbar } from "@/components/global-nav";
import { SiteFooter } from "@/components/site-footer";
import { EventLogWall } from "@/components/rebirth-game/event-log-wall";
import { GrowthPanels } from "@/components/rebirth-game/growth-panels";
import { LeaderboardPanel } from "@/components/rebirth-game/leaderboard-panel";
import { RulesTermsModal } from "@/components/rebirth-game/rules-terms-modal";
import { ShopModal } from "@/components/rebirth-game/shop-modal";
import { StatusHud } from "@/components/rebirth-game/status-hud";
import { useRebirthGame } from "@/components/rebirth-game/use-rebirth-game";
import { isAdFreeActive } from "@/lib/rebirth-game";
import { Button } from "@/components/ui/button";
import { ScrollText } from "lucide-react";

export function RebirthGameClient({
  initialUserId,
  initialDisplayName,
}: {
  initialUserId: string | null;
  initialDisplayName: string | null;
}) {
  const searchParams = useSearchParams();
  const game = useRebirthGame({ initialUserId, initialDisplayName });

  useEffect(() => {
    const paid = searchParams.get("paid");
    const sku = searchParams.get("sku");
    if (paid === "pending") {
      toast.message(
        sku
          ? `綠界付款處理中（${sku}）。成功後權益會由 Webhook 入帳，請稍後按「重新載入伺服器存檔」。`
          : "綠界付款處理中。成功後請重新載入伺服器存檔確認權益。"
      );
    }
  }, [searchParams]);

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
          totalRate={game.totalRate}
          authenticated={game.authenticated}
          syncing={game.syncing}
          actionPending={game.actionPending}
          onSync={() => void game.syncToCloud()}
          onOpenShop={() => game.setShopOpen(true)}
          onBeforeLogin={() => game.flushGuestProgress()}
        />

        <EventLogWall
          events={game.events}
          floats={game.floats}
          freeBoostsLeft={game.freeBoostsLeft}
          seasonPassBoosts={game.save.state.seasonPassBoosts}
          adFreeActive={isAdFreeActive(game.save.adFreeExpiresAt)}
          disabled={game.actionPending}
          onTrigger={() => void game.onTrigger()}
          onBoost={() => void game.onBoost()}
          onDoubleClaim={game.onDoubleClaim}
        />

        <GrowthPanels
          save={game.save}
          rates={game.rates}
          breakthrough={game.breakthrough}
          prestigePreview={game.prestigePreview}
          breakthroughList={game.breakthroughList}
          disabled={game.actionPending}
          lastPulls={game.lastPulls}
          onUpgrade={(track) => void game.upgrade(track)}
          onBreakthrough={() => void game.onBreakthrough()}
          onPrestige={() => void game.onPrestige()}
          onTalent={(track) => void game.onTalent(track)}
          onSummon={(pool, count) => void game.summon(pool, count)}
        />

        <LeaderboardPanel
          userId={game.userId}
          authenticated={game.authenticated}
        />

        <div className="flex justify-center pb-2">
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 text-white/60 hover:bg-white/10 hover:text-white"
            onClick={() => game.openRules(false)}
          >
            <ScrollText className="h-3.5 w-3.5" />
            遊戲規則／服務條款／付費須知
          </Button>
        </div>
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
        termsAcked={game.termsAcked}
        onBuy={(sku, amount) => void game.buy(sku, amount)}
        onOpenRules={() => game.openRules(true)}
      />

      <RulesTermsModal
        open={game.rulesOpen}
        onClose={() => {
          game.setRulesOpen(false);
          game.setRulesRequireAck(false);
        }}
        requireAck={game.rulesRequireAck}
        onAck={() => void game.acknowledgeTerms()}
      />
    </div>
  );
}
