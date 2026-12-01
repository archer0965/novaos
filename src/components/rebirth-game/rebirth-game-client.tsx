"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2, ScrollText } from "lucide-react";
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
          <p className="text-sm text-amber-200/80">載入重生短劇…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="marketing-site rebirth-shell flex flex-col text-slate-100">
      <GlobalNavbar
        variant="app"
        showAuthLinks={!game.authenticated}
        className="sticky top-0 z-40 border-white/10 bg-[#070d1c]/92 text-white backdrop-blur supports-[backdrop-filter]:bg-[#070d1c]/80"
      />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-3 px-3 pt-3 sm:space-y-4 sm:px-4 sm:pt-4 md:py-8 md:pt-6">
        {/* 1) 精簡狀態列 + 2×2 分數 */}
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

        {/* 2) 打臉主舞台：Log 牆 + 巨型 CTA（首屏核心） */}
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

        {/* 3) 養成／轉生／抽卡／排行 → 分頁，避免首屏被報表淹沒 */}
        <section className="rebirth-panel rounded-2xl border border-white/10 bg-[#0b1224]/85 p-3 sm:rounded-3xl sm:p-4 md:p-5">
          <Tabs defaultValue="growth">
            <TabsList className="rebirth-tab-strip mb-3 h-auto bg-white/5 p-1 sm:mb-4">
              <TabsTrigger
                value="growth"
                className="rebirth-touch shrink-0 data-[state=active]:bg-amber-400 data-[state=active]:text-slate-950"
              >
                養成／轉生／抽卡
              </TabsTrigger>
              <TabsTrigger
                value="board"
                className="rebirth-touch shrink-0 data-[state=active]:bg-sky-400 data-[state=active]:text-slate-950"
              >
                排行榜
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
            className="rebirth-touch gap-1.5 text-white/60 hover:bg-white/10 hover:text-white"
            onClick={() => game.openRules(false)}
          >
            <ScrollText className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">遊戲規則／服務條款／付費須知</span>
          </Button>
        </div>
      </main>

      <div className="mt-auto border-t border-white/10 bg-[#070d1c]">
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
