"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2, LogIn, Sparkles, Zap } from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/brand-logo";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import {
  applyFreeBoost,
  applyPrestige,
  canBreakthrough,
  applyBreakthrough,
  computeOfflineEarnings,
  createDefaultGameState,
  formatBigNumber,
  isAdFreeActive,
  productionRate,
  remainingFreeBoosts,
  talentMultiplier,
  TRACK_IDS,
  TRACK_LABELS,
  upgradeCost,
  totalAssets,
  prestigeMultiplierFromPoints,
  resolveBuffMultiplier,
  REBIRTH_GAME_PRODUCTS,
  realmTitle,
  type RebirthGameState,
  type TalentLevels,
  type TrackId,
  type GameProfileRow,
} from "@/lib/rebirth-game";

const LOCAL_KEY = "novaos.rebirth_game.local_v1";

type LocalSave = {
  displayName: string;
  realmStage: number;
  title: string;
  prestigeCount: number;
  prestigePoints: number;
  talents: TalentLevels;
  state: RebirthGameState;
  adFreeExpiresAt: string | null;
  seasonPassActive: boolean;
};

function loadLocal(): LocalSave {
  if (typeof window === "undefined") {
    const state = createDefaultGameState();
    return {
      displayName: "旅人",
      realmStage: 1,
      title: realmTitle(1),
      prestigeCount: 0,
      prestigePoints: 0,
      talents: { wealth: 0, ghost: 0, beast: 0 },
      state,
      adFreeExpiresAt: null,
      seasonPassActive: false,
    };
  }
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) throw new Error("empty");
    const parsed = JSON.parse(raw) as LocalSave;
    return {
      ...parsed,
      state: { ...createDefaultGameState(), ...parsed.state },
      talents: parsed.talents || { wealth: 0, ghost: 0, beast: 0 },
    };
  } catch {
    const state = createDefaultGameState();
    return {
      displayName: "旅人",
      realmStage: 1,
      title: realmTitle(1),
      prestigeCount: 0,
      prestigePoints: 0,
      talents: { wealth: 0, ghost: 0, beast: 0 },
      state,
      adFreeExpiresAt: null,
      seasonPassActive: false,
    };
  }
}

export function RebirthGameClient({
  initialUserId,
  initialDisplayName,
}: {
  initialUserId: string | null;
  initialDisplayName: string | null;
}) {
  const [save, setSave] = useState<LocalSave | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [buying, setBuying] = useState<string | null>(null);
  const authenticated = Boolean(initialUserId);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const local = loadLocal();
      if (initialDisplayName && local.displayName === "旅人") {
        local.displayName = initialDisplayName;
      }
      if (!authenticated) {
        if (!cancelled) setSave(local);
        return;
      }
      try {
        const res = await fetch("/api/rebirth-game/profile");
        const data = await res.json();
        if (data.authenticated && data.profile) {
          const p = data.profile as GameProfileRow;
          const next: LocalSave = {
            displayName: p.display_name || local.displayName,
            realmStage: p.realm_stage,
            title: p.title,
            prestigeCount: p.prestige_count,
            prestigePoints: p.prestige_points,
            talents: p.talent_levels,
            state: p.game_state,
            adFreeExpiresAt: p.ad_free_expires_at,
            seasonPassActive: p.season_pass_active,
          };
          if (!cancelled) {
            setSave(next);
            localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
          }
          return;
        }
      } catch {
        /* fall through to local */
      }
      if (!cancelled) setSave(local);
    })();
    return () => {
      cancelled = true;
    };
  }, [authenticated, initialDisplayName]);

  useEffect(() => {
    if (!save) return;
    localStorage.setItem(LOCAL_KEY, JSON.stringify(save));
  }, [save]);

  const settledOnce = useRef(false);

  const settleOffline = useCallback((claimDouble = false) => {
    setSave((prev) => {
      if (!prev) return prev;
      const result = computeOfflineEarnings({
        state: prev.state,
        talents: prev.talents,
        prestigePoints: prev.prestigePoints,
        seasonPassActive: prev.seasonPassActive,
        adFreeActive: isAdFreeActive(prev.adFreeExpiresAt),
        claimDouble,
      });
      if (result.gainedTotal > 0) {
        toast.success(
          `結算掛機收益 ${formatBigNumber(result.gainedTotal)}${
            result.doubleClaim ? "（雙倍）" : ""
          }`
        );
      }
      return { ...prev, state: result.state };
    });
  }, []);

  useEffect(() => {
    if (!save || settledOnce.current) return;
    settledOnce.current = true;
    const t = window.setTimeout(() => settleOffline(false), 200);
    return () => window.clearTimeout(t);
  }, [save, settleOffline, settledOnce]);

  const rates = useMemo(() => {
    if (!save) return null;
    const prestigeMul = prestigeMultiplierFromPoints(save.prestigePoints);
    const buff = resolveBuffMultiplier({
      seasonPassActive: save.seasonPassActive,
    });
    const out: Record<TrackId, number> = {
      wealth: 0,
      ghost: 0,
      beast: 0,
    };
    for (const track of TRACK_IDS) {
      const level =
        track === "wealth"
          ? save.state.wealthLevel
          : track === "ghost"
            ? save.state.ghostLevel
            : save.state.beastLevel;
      out[track] = productionRate({
        track,
        level,
        prestigeMultiplier: prestigeMul * talentMultiplier(save.talents, track),
        buffMultiplier: buff,
      });
    }
    return out;
  }, [save]);

  async function syncToCloud() {
    if (!authenticated || !save) {
      toast.message("請先登入以同步存檔與上榜");
      return;
    }
    setSyncing(true);
    try {
      const res = await fetch("/api/rebirth-game/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          display_name: save.displayName,
          title: save.title,
          realm_stage: save.realmStage,
          prestige_count: save.prestigeCount,
          prestige_points: save.prestigePoints,
          talent_levels: save.talents,
          game_state: save.state,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "同步失敗");
      toast.success("雲端存檔已同步");
      if (data.profile) {
        const p = data.profile as GameProfileRow;
        setSave({
          displayName: p.display_name,
          realmStage: p.realm_stage,
          title: p.title,
          prestigeCount: p.prestige_count,
          prestigePoints: p.prestige_points,
          talents: p.talent_levels,
          state: p.game_state,
          adFreeExpiresAt: p.ad_free_expires_at,
          seasonPassActive: p.season_pass_active,
        });
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "同步失敗");
    } finally {
      setSyncing(false);
    }
  }

  async function buy(sku: "ad_free_monthly" | "season_pass" | "daily_pack") {
    if (!authenticated) {
      toast.message("購買商品請先登入母站帳號");
      window.location.href = `/login?next=${encodeURIComponent("/rebirth-game")}`;
      return;
    }
    setBuying(sku);
    try {
      const res = await fetch("/api/rebirth-game/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          module: "rebirth_game",
          sku,
          amount:
            sku === "daily_pack"
              ? REBIRTH_GAME_PRODUCTS.daily_pack.defaultAmount
              : undefined,
        }),
      });
      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("text/html")) {
        const html = await res.text();
        document.open();
        document.write(html);
        document.close();
        return;
      }
      const data = await res.json();
      if (res.status === 401) {
        window.location.href =
          data.loginPath ||
          `/login?next=${encodeURIComponent("/rebirth-game")}`;
        return;
      }
      throw new Error(data.error || "無法建立付款");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "付款失敗");
    } finally {
      setBuying(null);
    }
  }

  function upgrade(track: TrackId) {
    setSave((prev) => {
      if (!prev) return prev;
      const level =
        track === "wealth"
          ? prev.state.wealthLevel
          : track === "ghost"
            ? prev.state.ghostLevel
            : prev.state.beastLevel;
      const cost = upgradeCost({ track, level });
      const assets =
        track === "wealth"
          ? prev.state.wealthAssets
          : track === "ghost"
            ? prev.state.ghostAssets
            : prev.state.beastAssets;
      if (assets < cost) {
        toast.error("資產不足，無法升級");
        return prev;
      }
      const state = { ...prev.state };
      if (track === "wealth") {
        state.wealthAssets -= cost;
        state.wealthLevel += 1;
      } else if (track === "ghost") {
        state.ghostAssets -= cost;
        state.ghostLevel += 1;
      } else {
        state.beastAssets -= cost;
        state.beastLevel += 1;
      }
      return { ...prev, state };
    });
  }

  function onBoost() {
    setSave((prev) => {
      if (!prev) return prev;
      const result = applyFreeBoost({
        state: prev.state,
        talents: prev.talents,
        prestigePoints: prev.prestigePoints,
        seasonPassActive: prev.seasonPassActive,
        preferSeasonPassBoost: true,
      });
      if (!result.ok) {
        toast.error(result.reason || "無法加速");
        return prev;
      }
      toast.success(
        `加速成功（${result.source === "season_pass" ? "通行證" : "每日免費"}）+${formatBigNumber(result.gainedTotal)}`
      );
      return { ...prev, state: result.state };
    });
  }

  function onPrestige() {
    setSave((prev) => {
      if (!prev) return prev;
      try {
        const result = applyPrestige({
          state: prev.state,
          talents: prev.talents,
          prestigePoints: prev.prestigePoints,
          prestigeCount: prev.prestigeCount,
        });
        toast.success(`轉生成功，獲得 PP ${result.gainedPoints}`);
        return {
          ...prev,
          state: result.state,
          talents: result.talents,
          prestigePoints: result.prestigePoints,
          prestigeCount: result.prestigeCount,
        };
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "無法轉生");
        return prev;
      }
    });
  }

  function onBreakthrough() {
    setSave((prev) => {
      if (!prev) return prev;
      const totalScore = totalAssets(prev.state);
      try {
        const result = applyBreakthrough({
          realmStage: prev.realmStage,
          prestigeCount: prev.prestigeCount,
          totalScore,
          state: prev.state,
        });
        toast.success(`突破成功：${result.title}`);
        return {
          ...prev,
          realmStage: result.realmStage,
          title: result.title,
          state: result.state,
        };
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "無法突破");
        return prev;
      }
    });
  }

  if (!save || !rates) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const breakthrough = canBreakthrough({
    realmStage: save.realmStage,
    prestigeCount: save.prestigeCount,
    totalScore: totalAssets(save.state),
    state: save.state,
  });
  const freeLeft = remainingFreeBoosts(save.state);
  const loginHref = `/login?next=${encodeURIComponent("/rebirth-game")}`;

  return (
    <div className="flex min-h-screen flex-col bg-[radial-gradient(ellipse_at_top,_#dbeafe_0%,_#f8fafc_45%,_#eef2ff_100%)]">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-5">
        <BrandLogo href="/" />
        <div className="flex items-center gap-2">
          {!authenticated ? (
            <Button asChild variant="outline" className="gap-2">
              <Link href={loginHref}>
                <LogIn className="h-4 w-4" />
                登入同步
              </Link>
            </Button>
          ) : (
            <Button
              variant="outline"
              className="gap-2"
              disabled={syncing}
              onClick={() => void syncToCloud()}
            >
              {syncing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              同步雲端
            </Button>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16">
        <section className="rounded-3xl border border-border/70 bg-white/80 p-6 shadow-sm backdrop-blur">
          <p className="text-sm font-medium text-primary">
            拓新雲端 NovaOS · 重生短劇放置遊戲
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight md:text-4xl">
            {save.title}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            {authenticated
              ? `已登入（${save.displayName}）。購買與排行榜會綁定母站 user_id。`
              : "未登入可本地試玩；存檔同步、上榜與購買商品時會引導登入。暫不接廣告 SDK，加速改用每日免費次數。"}
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="總資產" value={formatBigNumber(totalAssets(save.state))} />
            <Stat label="轉生次數" value={String(save.prestigeCount)} />
            <Stat label="轉生點 PP" value={formatBigNumber(save.prestigePoints)} />
            <Stat
              label="突破材料"
              value={String(save.state.breakthroughMaterials)}
            />
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={() => settleOffline(true)} variant="secondary">
              結算離線（可雙倍）
            </Button>
            <Button onClick={onBoost} className="gap-2">
              <Zap className="h-4 w-4" />
              免費加速（剩 {freeLeft}
              {save.state.seasonPassBoosts
                ? `／證 ${save.state.seasonPassBoosts}`
                : ""}
              ）
            </Button>
            <Button variant="outline" onClick={onPrestige}>
              轉生
            </Button>
            <Button
              variant="outline"
              onClick={onBreakthrough}
              disabled={!breakthrough.ok}
              title={breakthrough.reason}
            >
              境界突破
            </Button>
          </div>
          {!breakthrough.ok && breakthrough.reason ? (
            <p className="mt-2 text-xs text-muted-foreground">
              突破條件：{breakthrough.reason}
            </p>
          ) : null}
        </section>

        <section className="mt-6 grid gap-4 md:grid-cols-3">
          {TRACK_IDS.map((track) => {
            const level =
              track === "wealth"
                ? save.state.wealthLevel
                : track === "ghost"
                  ? save.state.ghostLevel
                  : save.state.beastLevel;
            const assets =
              track === "wealth"
                ? save.state.wealthAssets
                : track === "ghost"
                  ? save.state.ghostAssets
                  : save.state.beastAssets;
            const cost = upgradeCost({ track, level });
            return (
              <div
                key={track}
                className="rounded-2xl border border-border/70 bg-white/75 p-5 shadow-sm"
              >
                <h2 className="text-lg font-semibold">
                  {TRACK_LABELS[track]}系
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Lv.{level} · 產出 {formatBigNumber(rates[track])}/秒
                </p>
                <p className="mt-3 text-2xl font-semibold tabular-nums">
                  {formatBigNumber(assets)}
                </p>
                <Button
                  className="mt-4 w-full"
                  onClick={() => upgrade(track)}
                >
                  升級（{formatBigNumber(cost)}）
                </Button>
              </div>
            );
          })}
        </section>

        <section className="mt-6 rounded-2xl border border-border/70 bg-white/75 p-5 shadow-sm">
          <h2 className="text-lg font-semibold">綠界商品（module=rebirth_game）</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            付款成功後由 Webhook 驗簽＋冪等發貨；月卡自 max(now, 既有到期) 加 30 天。
          </p>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <ShopCard
              title={REBIRTH_GAME_PRODUCTS.ad_free_monthly.name}
              price={`NT$${REBIRTH_GAME_PRODUCTS.ad_free_monthly.amount}`}
              blurb={REBIRTH_GAME_PRODUCTS.ad_free_monthly.blurb}
              loading={buying === "ad_free_monthly"}
              onBuy={() => void buy("ad_free_monthly")}
            />
            <ShopCard
              title={REBIRTH_GAME_PRODUCTS.season_pass.name}
              price={`NT$${REBIRTH_GAME_PRODUCTS.season_pass.amount}`}
              blurb={REBIRTH_GAME_PRODUCTS.season_pass.blurb}
              loading={buying === "season_pass"}
              onBuy={() => void buy("season_pass")}
            />
            <ShopCard
              title={REBIRTH_GAME_PRODUCTS.daily_pack.name}
              price={`NT$${REBIRTH_GAME_PRODUCTS.daily_pack.minAmount}–${REBIRTH_GAME_PRODUCTS.daily_pack.maxAmount}`}
              blurb={REBIRTH_GAME_PRODUCTS.daily_pack.blurb}
              loading={buying === "daily_pack"}
              onBuy={() => void buy("daily_pack")}
            />
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border/60 bg-slate-50/80 px-3 py-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function ShopCard({
  title,
  price,
  blurb,
  loading,
  onBuy,
}: {
  title: string;
  price: string;
  blurb: string;
  loading: boolean;
  onBuy: () => void;
}) {
  return (
    <div className="rounded-xl border border-border/70 p-4">
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-sm text-primary">{price}</p>
      <p className="mt-2 text-xs text-muted-foreground">{blurb}</p>
      <Button className="mt-3 w-full gap-2" disabled={loading} onClick={onBuy}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        綠界付款
      </Button>
    </div>
  );
}
