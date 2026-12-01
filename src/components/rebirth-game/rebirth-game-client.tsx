"use client";

import { useCallback, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2, ScrollText } from "lucide-react";
import { toast } from "sonner";
import { GlobalNavbar } from "@/components/global-nav";
import { SiteFooter } from "@/components/site-footer";
import {
  CelebrationFx,
  useCelebrationQueue,
} from "@/components/rebirth-game/celebration-fx";
import { EventLogWall } from "@/components/rebirth-game/event-log-wall";
import { GrowthPanels } from "@/components/rebirth-game/growth-panels";
import { LeaderboardPanel } from "@/components/rebirth-game/leaderboard-panel";
import { RulesTermsModal } from "@/components/rebirth-game/rules-terms-modal";
import { ShopModal } from "@/components/rebirth-game/shop-modal";
import { StatusHud } from "@/components/rebirth-game/status-hud";
import { useRebirthGame } from "@/components/rebirth-game/use-rebirth-game";
import {
  formatBigNumber,
  isAdFreeActive,
  TRIGGER_BURST_SECONDS,
} from "@/lib/rebirth-game";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function RebirthGameClient({
  initialUserId,
  initialDisplayName,
}: {
  initialUserId: string | null;
  initialDisplayName: string | null;
}) {
  const searchParams = useSearchParams();
  const game = useRebirthGame({ initialUserId, initialDisplayName });
  const modalOpen = game.shopOpen || game.rulesOpen;
  const { event: celebrationEvent, celebrate, clear: clearCelebration } =
    useCelebrationQueue();

  const onCelebrate = useCallback(
    (
      kind: Parameters<typeof celebrate>[0],
      title: string,
      subtitle?: string
    ) => {
      celebrate(kind, title, subtitle);
    },
    [celebrate]
  );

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

  useEffect(() => {
    if (!modalOpen) return;
    const prev = document.body.style.overflow;
    document.body.classList.add("rebirth-modal-open");
    document.body.style.overflow = "hidden";
    return () => {
      document.body.classList.remove("rebirth-modal-open");
      document.body.style.overflow = prev;
    };
  }, [modalOpen]);

  if (!game.save || !game.rates) {
    return (
      <div className="rebirth-shell flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 px-4 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-amber-300" />
          <p className="rebirth-title-glow text-sm font-semibold">
            載入萬界打臉現場…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="marketing-site rebirth-shell flex flex-col text-slate-100">
      <GlobalNavbar
        variant="app"
        showAuthLinks={!game.authenticated}
        className="sticky top-0 z-40 border-amber-400/20 bg-[#090d16]/92 text-amber-50 backdrop-blur supports-[backdrop-filter]:bg-[#090d16]/82"
      />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-3 px-3 pt-3 sm:space-y-4 sm:px-4 sm:pt-4 md:py-8 md:pt-6">
        <StatusHud
          save={game.save}
          rates={game.rates}
          totalRate={game.totalRate}
          authenticated={game.authenticated}
          syncing={game.syncing}
          actionPending={game.actionPending}
          cloudError={game.cloudError}
          compactScores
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
          lastBurstText={
            game.lastBurstText ||
            `+${formatBigNumber(game.totalRate * TRIGGER_BURST_SECONDS)}`
          }
          onTrigger={() => void game.onTrigger()}
          onBoost={() => void game.onBoost()}
          onDoubleClaim={game.onDoubleClaim}
        />

        <section className="rebirth-panel rebirth-keep-glow rebirth-glow-violet rounded-2xl bg-[#0e1424]/88 p-3 sm:rounded-3xl sm:p-4 md:p-5">
          <Tabs defaultValue="growth">
            <TabsList className="rebirth-tab-strip mb-3 h-auto bg-black/30 p-1 sm:mb-4">
              <TabsTrigger
                value="growth"
                className="rebirth-touch shrink-0 data-[state=active]:bg-amber-400 data-[state=active]:text-slate-950 data-[state=active]:shadow-[0_0_16px_rgba(245,158,11,0.35)]"
              >
                養成／轉生／抽卡
              </TabsTrigger>
              <TabsTrigger
                value="board"
                className="rebirth-touch shrink-0 data-[state=active]:bg-amber-400 data-[state=active]:text-slate-950 data-[state=active]:shadow-[0_0_16px_rgba(245,158,11,0.35)]"
              >
                【萬界至尊榜】
              </TabsTrigger>
            </TabsList>
            <TabsContent value="growth" className="mt-0 outline-none">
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
                onCelebrate={onCelebrate}
                embedded
              />
            </TabsContent>
            <TabsContent value="board" className="mt-0 outline-none">
              <LeaderboardPanel
                userId={game.userId}
                authenticated={game.authenticated}
                embedded
              />
            </TabsContent>
          </Tabs>
        </section>

        <div className="flex justify-center pb-1">
          <Button
            variant="ghost"
            size="sm"
            className="rebirth-touch gap-1.5 text-amber-100/60 hover:bg-amber-400/10 hover:text-amber-100"
            onClick={() => game.openRules(false)}
          >
            <ScrollText className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">遊戲規則／服務條款／付費須知</span>
          </Button>
        </div>
      </main>

      <div className="mt-auto border-t border-amber-400/15 bg-[#090d16]">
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

      <CelebrationFx event={celebrationEvent} onDone={clearCelebration} />
    </div>
  );
}
