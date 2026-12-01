"use client";

import { useState } from "react";
import { Loader2, ScrollText, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { REBIRTH_GAME_PRODUCTS } from "@/lib/rebirth-game";
import type { LocalSave } from "@/components/rebirth-game/types";
import { cn } from "@/lib/utils";

export function ShopModal({
  open,
  onClose,
  save,
  authenticated,
  buying,
  termsAcked,
  onBuy,
  onOpenRules,
}: {
  open: boolean;
  onClose: () => void;
  save: LocalSave;
  authenticated: boolean;
  buying: string | null;
  termsAcked: boolean;
  onBuy: (
    sku: "ad_free_monthly" | "season_pass" | "daily_pack",
    amount?: number
  ) => void;
  onOpenRules: () => void;
}) {
  const [dailyAmount, setDailyAmount] = useState<number>(
    REBIRTH_GAME_PRODUCTS.daily_pack.defaultAmount
  );
  const [checkoutAck, setCheckoutAck] = useState(false);
  if (!open) return null;

  const dailySoldOut =
    save.state.dailyPackPurchases >=
    REBIRTH_GAME_PRODUCTS.daily_pack.dailyLimit;
  const canCheckout = termsAcked || checkoutAck;

  function guardBuy(
    sku: "ad_free_monthly" | "season_pass" | "daily_pack",
    amount?: number
  ) {
    if (!termsAcked && !checkoutAck) {
      onOpenRules();
      return;
    }
    onBuy(sku, amount);
  }

  return (
    <div className="rebirth-modal-backdrop fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <button
        type="button"
        aria-label="關閉商城"
        className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm max-md:backdrop-blur-none max-md:bg-slate-950/85"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rebirth-shop-title"
        className="rebirth-modal-sheet rebirth-keep-glow rebirth-glow-gold relative z-10 w-full max-w-lg rounded-t-3xl bg-[#0e1424] p-4 sm:rounded-3xl sm:p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.16em] text-amber-300/90">
              GAME PACKS · 特權禮包
            </p>
            <h2
              id="rebirth-shop-title"
              className="rebirth-title-glow font-display text-2xl font-semibold"
            >
              萬界商城
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rebirth-touch rounded-lg p-2 text-white/70 hover:bg-white/10 hover:text-white"
            aria-label="關閉"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!authenticated ? (
          <p className="mt-3 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-sm text-amber-100">
            購買前會引導登入拓新雲端帳號；訂單帶上 module=rebirth_game。
          </p>
        ) : null}

        <div className="mt-3 rounded-xl border border-violet-400/25 bg-violet-500/10 p-3 text-sm text-white/70">
          <button
            type="button"
            onClick={onOpenRules}
            className="inline-flex items-center gap-1.5 text-amber-200 hover:underline"
          >
            <ScrollText className="h-3.5 w-3.5" />
            查看遊戲規則／服務條款／付費與退款須知
          </button>
          {!termsAcked ? (
            <label className="mt-2 flex cursor-pointer items-start gap-2">
              <input
                type="checkbox"
                className="mt-1 accent-amber-400"
                checked={checkoutAck}
                onChange={(e) => setCheckoutAck(e.target.checked)}
              />
              <span>
                結帳前確認：我了解數位商品（月卡／通行證／每日包）原則上不退款，並同意相關條款。
              </span>
            </label>
          ) : (
            <p className="mt-2 text-xs text-emerald-300/90">
              已確認條款，可進行綠界付款。
            </p>
          )}
        </div>

        <div className="mt-4 space-y-3">
          <ShopItem
            vip
            title={`$${REBIRTH_GAME_PRODUCTS.ad_free_monthly.amount}/月 VIP 免廣告月卡`}
            blurb={`${REBIRTH_GAME_PRODUCTS.ad_free_monthly.blurb}（效期 ${REBIRTH_GAME_PRODUCTS.ad_free_monthly.days} 天）`}
            badge="VIP 尊享"
            loading={buying === "ad_free_monthly"}
            disabled={!canCheckout}
            onBuy={() => guardBuy("ad_free_monthly")}
          />
          <ShopItem
            title={`$${REBIRTH_GAME_PRODUCTS.season_pass.amount}/賽季 萬界通行證`}
            blurb={
              save.seasonPassActive
                ? `${REBIRTH_GAME_PRODUCTS.season_pass.blurb}（目前已啟用，可再加發加速）`
                : REBIRTH_GAME_PRODUCTS.season_pass.blurb
            }
            badge="賽季特權"
            accent="violet"
            loading={buying === "season_pass"}
            disabled={!canCheckout}
            onBuy={() => guardBuy("season_pass")}
          />

          <div className="rebirth-game-card rebirth-glow-crimson rebirth-keep-glow relative p-4">
            <span className="rebirth-vip-ribbon">限購</span>
            <p className="pr-12 font-display text-lg font-semibold text-white">
              ${REBIRTH_GAME_PRODUCTS.daily_pack.minAmount}～$
              {REBIRTH_GAME_PRODUCTS.daily_pack.maxAmount} 每日突破包
            </p>
            <p className="mt-1 text-xs text-white/55">
              {REBIRTH_GAME_PRODUCTS.daily_pack.blurb}
            </p>
            {dailySoldOut ? (
              <p className="mt-3 rounded-lg bg-rose-500/15 px-3 py-2 text-sm text-rose-200">
                已售罄 · 明日重置（台北時間）
              </p>
            ) : (
              <>
                <label className="mt-3 block text-xs text-white/50">
                  選擇金額（NT$）
                  <input
                    type="range"
                    min={REBIRTH_GAME_PRODUCTS.daily_pack.minAmount}
                    max={REBIRTH_GAME_PRODUCTS.daily_pack.maxAmount}
                    step={5}
                    value={dailyAmount}
                    onChange={(e) => setDailyAmount(Number(e.target.value))}
                    className="mt-2 w-full accent-amber-400"
                  />
                  <span className="mt-1 block text-sm font-semibold text-amber-200">
                    NT${dailyAmount}
                  </span>
                </label>
                <Button
                  className="rebirth-touch mt-3 w-full gap-2 bg-gradient-to-r from-amber-400 to-orange-500 font-semibold text-slate-950 hover:from-amber-300 hover:to-orange-400"
                  disabled={buying === "daily_pack" || !canCheckout}
                  onClick={() => guardBuy("daily_pack", dailyAmount)}
                >
                  {buying === "daily_pack" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  開啟禮包
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ShopItem({
  title,
  blurb,
  badge,
  vip,
  accent = "gold",
  loading,
  disabled,
  onBuy,
}: {
  title: string;
  blurb: string;
  badge: string;
  vip?: boolean;
  accent?: "gold" | "violet";
  loading: boolean;
  disabled?: boolean;
  onBuy: () => void;
}) {
  return (
    <div
      className={cn(
        "rebirth-game-card rebirth-keep-glow relative p-4",
        accent === "gold" ? "rebirth-glow-gold" : "rebirth-glow-violet"
      )}
    >
      <span className="rebirth-vip-ribbon">{vip ? "VIP 尊享" : badge}</span>
      <p className="pr-14 font-display text-lg font-semibold text-white">
        {title}
      </p>
      <p className="mt-1 text-xs text-white/55">{blurb}</p>
      <Button
        className="rebirth-touch mt-3 w-full gap-2 bg-gradient-to-r from-amber-400 to-orange-500 font-semibold text-slate-950 hover:from-amber-300 hover:to-orange-400"
        disabled={loading || disabled}
        onClick={onBuy}
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
        開啟禮包
      </Button>
    </div>
  );
}
