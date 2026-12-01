"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  CelebrationFx,
  useCelebrationQueue,
} from "@/components/rebirth-game/celebration-fx";
import { GameArtImg } from "@/components/rebirth-game/art/game-art-img";
import { GAME_BACKGROUNDS } from "@/components/rebirth-game/art/game-art";
import {
  GameBottomTabs,
  GameTopBar,
  type GameTabId,
} from "@/components/rebirth-game/game-chrome";
import { GameStage } from "@/components/rebirth-game/game-stage";
import { GrowthPanels } from "@/components/rebirth-game/growth-panels";
import { LeaderboardPanel } from "@/components/rebirth-game/leaderboard-panel";
import { RulesTermsModal } from "@/components/rebirth-game/rules-terms-modal";
import { ScoreCardsStrip } from "@/components/rebirth-game/score-cards-strip";
import { ShopModal } from "@/components/rebirth-game/shop-modal";
import { useRebirthGame } from "@/components/rebirth-game/use-rebirth-game";
import {
  formatBigNumber,
  isAdFreeActive,
  TRACK_IDS,
  TRIGGER_BURST_SECONDS,
  type TrackId,
} from "@/lib/rebirth-game";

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
  const [tab, setTab] = useState<GameTabId>("stage");
  const [hitPulse, setHitPulse] = useState(0);
  const [activeTrack, setActiveTrack] = useState<TrackId>("wealth");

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

  const burstText = useMemo(() => {
    if (game.lastBurstText) return game.lastBurstText;
    if (!game.totalRate) return "暴擊！";
    return `+${formatBigNumber(game.totalRate * TRIGGER_BURST_SECONDS)}`;
  }, [game.lastBurstText, game.totalRate]);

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

  // Cycle stage hero with realm for visual variety
  useEffect(() => {
    if (!game.save) return;
    const idx = Math.min(
      TRACK_IDS.length - 1,
      Math.max(0, (game.save.realmStage - 1) % TRACK_IDS.length)
    );
    setActiveTrack(TRACK_IDS[idx]!);
  }, [game.save?.realmStage, game.save]);

  if (!game.save || !game.rates) {
    return (
      <div className="rebirth-shell flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 px-4 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-amber-300" />
          <p className="rebirth-title-glow text-sm font-semibold">
            載入 2D 打臉舞台…
          </p>
        </div>
      </div>
    );
  }

  const growthProps = {
    save: game.save,
    rates: game.rates,
    breakthrough: game.breakthrough,
    prestigePreview: game.prestigePreview,
    breakthroughList: game.breakthroughList,
    disabled: game.actionPending,
    lastPulls: game.lastPulls,
    onUpgrade: (track: TrackId) => {
      setActiveTrack(track);
      void game.upgrade(track);
    },
    onBreakthrough: () => void game.onBreakthrough(),
    onPrestige: () => void game.onPrestige(),
    onTalent: (track: TrackId) => void game.onTalent(track),
    onSummon: (pool: "ghost" | "beast", count: 1 | 10) =>
      game.summon(pool, count),
    onCelebrate,
    embedded: true as const,
  };

  return (
    <div className="marketing-site rebirth-shell relative flex min-h-[100dvh] flex-col text-slate-100">
      <GameArtImg
        src={GAME_BACKGROUNDS.main}
        alt=""
        className="pointer-events-none fixed inset-0 -z-10 h-full w-full"
        imgClassName="object-cover"
        fallback={<span className="fixed inset-0 -z-10 bg-[#090d16]" />}
      />

      <GameTopBar
        save={game.save}
        totalRate={game.totalRate}
        authenticated={game.authenticated}
        syncing={game.syncing}
        actionPending={game.actionPending}
        onSync={() => void game.syncToCloud()}
        onOpenShop={() => game.setShopOpen(true)}
        onOpenRules={() => game.openRules(false)}
        onBeforeLogin={() => game.flushGuestProgress()}
      />

      {game.cloudError ? (
        <div className="mx-auto w-full max-w-6xl px-3 pt-2 sm:px-4">
          <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-100">
            {game.cloudError}
          </div>
        </div>
      ) : null}

      <div className="mx-auto w-full max-w-6xl px-3 pt-2 sm:px-4">
        <ScoreCardsStrip save={game.save} rates={game.rates} compact />
      </div>

      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-3 pb-20 sm:px-4 sm:py-4 sm:pb-24">
        {tab === "stage" ? (
          <GameStage
            realmStage={game.save.realmStage}
            title={game.save.title}
            activeTrack={activeTrack}
            burstText={burstText}
            events={game.events}
            disabled={game.actionPending}
            freeBoostsLeft={game.freeBoostsLeft}
            seasonPassBoosts={game.save.state.seasonPassBoosts}
            adFreeActive={isAdFreeActive(game.save.adFreeExpiresAt)}
            hitPulse={hitPulse}
            onSlap={() => {
              setHitPulse((n) => n + 1);
              setActiveTrack(
                TRACK_IDS[Math.floor(Math.random() * TRACK_IDS.length)]!
              );
              void game.onTrigger();
            }}
            onBoost={() => void game.onBoost()}
            onDoubleClaim={game.onDoubleClaim}
          />
        ) : null}

        {tab === "growth" ? (
          <GrowthPanels {...growthProps} forceTab="upgrade" />
        ) : null}

        {tab === "talent" ? (
          <GrowthPanels {...growthProps} forceTab="talent" />
        ) : null}

        {tab === "summon" ? (
          <GrowthPanels {...growthProps} forceTab="summon" />
        ) : null}

        {tab === "board" ? (
          <LeaderboardPanel
            userId={game.userId}
            authenticated={game.authenticated}
          />
        ) : null}
      </main>

      <GameBottomTabs tab={tab} onChange={setTab} />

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
