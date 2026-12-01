"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  applyBreakthrough,
  applyFreeBoost,
  applyPrestige,
  canBreakthrough,
  canPrestige,
  canSpendPpOnTalent,
  computeOfflineEarnings,
  computePrestigePoints,
  createDefaultGameState,
  formatBigNumber,
  isAdFreeActive,
  levelsMap,
  listBreakthroughRequirements,
  productionRate,
  prestigeMultiplierFromPoints,
  remainingFreeBoosts,
  resolveBuffMultiplier,
  realmTitle,
  spendPpOnTalent,
  talentMultiplier,
  totalAssets,
  totalProductionPerSecond,
  TRACK_IDS,
  upgradeCost,
  type GameProfileRow,
  type TrackId,
} from "@/lib/rebirth-game";
import {
  createDramaEvent,
  floatTone,
  upgradeEvent,
  type DramaEvent,
  type FloatNumber,
} from "@/components/rebirth-game/events";
import {
  LOCAL_SAVE_KEY,
  type LocalSave,
} from "@/components/rebirth-game/types";

function defaultSave(displayName?: string | null): LocalSave {
  return {
    displayName: displayName?.trim() || "旅人",
    realmStage: 1,
    title: realmTitle(1),
    prestigeCount: 0,
    prestigePoints: 0,
    talents: { wealth: 0, ghost: 0, beast: 0 },
    state: createDefaultGameState(),
    adFreeExpiresAt: null,
    seasonPassActive: false,
  };
}

function loadLocal(displayName?: string | null): LocalSave {
  if (typeof window === "undefined") return defaultSave(displayName);
  try {
    const raw = localStorage.getItem(LOCAL_SAVE_KEY);
    if (!raw) return defaultSave(displayName);
    const parsed = JSON.parse(raw) as LocalSave;
    return {
      ...defaultSave(displayName),
      ...parsed,
      state: { ...createDefaultGameState(), ...parsed.state },
      talents: parsed.talents || { wealth: 0, ghost: 0, beast: 0 },
      displayName:
        parsed.displayName || displayName?.trim() || "旅人",
    };
  } catch {
    return defaultSave(displayName);
  }
}

function profileToSave(p: GameProfileRow, fallbackName: string): LocalSave {
  return {
    displayName: p.display_name || fallbackName,
    realmStage: p.realm_stage,
    title: p.title,
    prestigeCount: p.prestige_count,
    prestigePoints: p.prestige_points,
    talents: p.talent_levels,
    state: p.game_state,
    adFreeExpiresAt: p.ad_free_expires_at,
    seasonPassActive: p.season_pass_active,
  };
}

export function useRebirthGame(input: {
  initialUserId: string | null;
  initialDisplayName: string | null;
}) {
  const authenticated = Boolean(input.initialUserId);
  const [save, setSave] = useState<LocalSave | null>(null);
  const [events, setEvents] = useState<DramaEvent[]>([]);
  const [floats, setFloats] = useState<FloatNumber[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [buying, setBuying] = useState<string | null>(null);
  const [shopOpen, setShopOpen] = useState(false);
  const settledOnce = useRef(false);
  const triggerLock = useRef(false);

  const pushEvent = useCallback((event: DramaEvent) => {
    setEvents((prev) => [event, ...prev].slice(0, 40));
  }, []);

  const pushFloat = useCallback(
    (text: string, kind: DramaEvent["kind"], x = 50, y = 42) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const item: FloatNumber = {
        id,
        text,
        tone: floatTone(kind),
        x: x + (Math.random() * 16 - 8),
        y: y + (Math.random() * 10 - 5),
      };
      setFloats((prev) => [...prev, item].slice(-12));
      window.setTimeout(() => {
        setFloats((prev) => prev.filter((f) => f.id !== id));
      }, 1200);
    },
    []
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const local = loadLocal(input.initialDisplayName);
      if (!authenticated) {
        if (!cancelled) {
          setSave(local);
          pushEvent(
            createDramaEvent("system", {
              title: "本地試玩",
              body: "未登入亦可體驗。存檔同步、上榜與購買請登入拓新雲端。",
            })
          );
        }
        return;
      }
      try {
        const res = await fetch("/api/rebirth-game/profile");
        const data = await res.json();
        if (data.authenticated && data.profile) {
          const next = profileToSave(
            data.profile as GameProfileRow,
            input.initialDisplayName || "旅人"
          );
          if (!cancelled) {
            setSave(next);
            localStorage.setItem(LOCAL_SAVE_KEY, JSON.stringify(next));
            pushEvent(
              createDramaEvent("system", {
                title: "雲端存檔已載入",
                body: `歡迎回來，${next.displayName}。`,
              })
            );
          }
          return;
        }
      } catch {
        /* local fallback */
      }
      if (!cancelled) setSave(local);
    })();
    return () => {
      cancelled = true;
    };
  }, [authenticated, input.initialDisplayName, pushEvent]);

  useEffect(() => {
    if (!save) return;
    localStorage.setItem(LOCAL_SAVE_KEY, JSON.stringify(save));
  }, [save]);

  const settleOffline = useCallback(
    (claimDouble = false) => {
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
          const label = `+${formatBigNumber(result.gainedTotal)}${
            result.doubleClaim ? " 雙倍" : ""
          }`;
          pushFloat(label, "boost");
          pushEvent(
            createDramaEvent("boost", {
              title: result.doubleClaim ? "雙倍離線收益" : "離線收益結算",
              body: `掛機結算獲得 ${formatBigNumber(result.gainedTotal)}${
                result.usedReducedRate ? "（含超時衰減）" : ""
              }`,
            })
          );
          toast.success(`結算 ${formatBigNumber(result.gainedTotal)}`);
        } else {
          toast.message("目前沒有可結算的離線收益");
        }
        return { ...prev, state: result.state };
      });
    },
    [pushEvent, pushFloat]
  );

  useEffect(() => {
    if (!save || settledOnce.current) return;
    settledOnce.current = true;
    const t = window.setTimeout(() => settleOffline(false), 250);
    return () => window.clearTimeout(t);
  }, [save, settleOffline]);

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
      out[track] = productionRate({
        track,
        level: levelsMap(save.state)[track],
        prestigeMultiplier: prestigeMul * talentMultiplier(save.talents, track),
        buffMultiplier: buff,
      });
    }
    return out;
  }, [save]);

  const totalRate = useMemo(() => {
    if (!save) return 0;
    return totalProductionPerSecond({
      levels: levelsMap(save.state),
      talents: save.talents,
      prestigePoints: save.prestigePoints,
      seasonPassActive: save.seasonPassActive,
    });
  }, [save]);

  const breakthrough = useMemo(() => {
    if (!save) return null;
    return canBreakthrough({
      realmStage: save.realmStage,
      prestigeCount: save.prestigeCount,
      totalScore: totalAssets(save.state),
      state: save.state,
    });
  }, [save]);

  const prestigePreview = useMemo(() => {
    if (!save) return null;
    const check = canPrestige({ state: save.state });
    const withTalent = computePrestigePoints(
      totalAssets(save.state),
      save.talents
    );
    return { ...check, pointsWithTalent: withTalent };
  }, [save]);

  function upgrade(track: TrackId) {
    setSave((prev) => {
      if (!prev) return prev;
      const level = levelsMap(prev.state)[track];
      const cost = upgradeCost({ track, level });
      const assets =
        track === "wealth"
          ? prev.state.wealthAssets
          : track === "ghost"
            ? prev.state.ghostAssets
            : prev.state.beastAssets;
      if (assets < cost) {
        queueMicrotask(() => toast.error("資產不足，無法升級"));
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
      const nextLevel = level + 1;
      queueMicrotask(() => {
        pushEvent(upgradeEvent(track, nextLevel, cost));
        pushFloat(`Lv.${nextLevel}`, track);
      });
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
      pushFloat(`+${formatBigNumber(result.gainedTotal)}`, "boost");
      pushEvent(
        createDramaEvent("boost", {
          title:
            result.source === "season_pass" ? "通行證加速" : "每日免費加速",
          body: `快轉短劇，瞬間灌入 ${formatBigNumber(result.gainedTotal)}`,
        })
      );
      return { ...prev, state: result.state };
    });
  }

  function onDoubleClaim() {
    settleOffline(true);
  }

  function onTrigger() {
    if (triggerLock.current || !save) return;
    triggerLock.current = true;
    window.setTimeout(() => {
      triggerLock.current = false;
    }, 450);

    const burst =
      totalProductionPerSecond({
        levels: levelsMap(save.state),
        talents: save.talents,
        prestigePoints: save.prestigePoints,
        seasonPassActive: save.seasonPassActive,
      }) * 12;
    const share = burst / TRACK_IDS.length;
    const track = TRACK_IDS[Math.floor(Math.random() * TRACK_IDS.length)]!;
    setSave((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        state: {
          ...prev.state,
          wealthAssets: prev.state.wealthAssets + share,
          ghostAssets: prev.state.ghostAssets + share,
          beastAssets: prev.state.beastAssets + share,
        },
      };
    });
    pushFloat(`+${formatBigNumber(burst)}`, track);
    pushEvent(createDramaEvent(track === "wealth" ? "trigger" : track));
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
        pushFloat(`+${result.gainedPoints} PP`, "prestige");
        pushEvent(
          createDramaEvent("prestige", {
            body: `二次重生成功，獲得轉生點 ${result.gainedPoints}。`,
          })
        );
        toast.success(`轉生成功 +${result.gainedPoints} PP`);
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
      try {
        const result = applyBreakthrough({
          realmStage: prev.realmStage,
          prestigeCount: prev.prestigeCount,
          totalScore: totalAssets(prev.state),
          state: prev.state,
        });
        pushFloat(result.title, "breakthrough");
        pushEvent(
          createDramaEvent("breakthrough", {
            body: `突破至「${result.title}」（階段 ${result.realmStage}/5）`,
          })
        );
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

  function onTalent(track: TrackId) {
    setSave((prev) => {
      if (!prev) return prev;
      const gate = canSpendPpOnTalent({
        talents: prev.talents,
        prestigePoints: prev.prestigePoints,
        track,
      });
      if (!gate.ok) {
        toast.error(gate.reason || "無法升級天賦");
        return prev;
      }
      try {
        const result = spendPpOnTalent({
          talents: prev.talents,
          prestigePoints: prev.prestigePoints,
          track,
        });
        pushFloat(`${result.label} Lv.${result.talents[track]}`, "talent");
        pushEvent(
          createDramaEvent("talent", {
            body: `消耗 ${result.cost} PP，${result.label}天賦升至 Lv.${result.talents[track]}`,
          })
        );
        return {
          ...prev,
          talents: result.talents,
          prestigePoints: result.prestigePoints,
        };
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "天賦升級失敗");
        return prev;
      }
    });
  }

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
        setSave(
          profileToSave(
            data.profile as GameProfileRow,
            save.displayName
          )
        );
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "同步失敗");
    } finally {
      setSyncing(false);
    }
  }

  async function buy(
    sku: "ad_free_monthly" | "season_pass" | "daily_pack",
    amount?: number
  ) {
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
          amount: sku === "daily_pack" ? amount : undefined,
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

  return {
    authenticated,
    userId: input.initialUserId,
    save,
    rates,
    totalRate,
    events,
    floats,
    syncing,
    buying,
    shopOpen,
    setShopOpen,
    breakthrough,
    prestigePreview,
    breakthroughList: listBreakthroughRequirements(),
    freeBoostsLeft: save ? remainingFreeBoosts(save.state) : 0,
    upgrade,
    onBoost,
    onDoubleClaim,
    onTrigger,
    onPrestige,
    onBreakthrough,
    onTalent,
    syncToCloud,
    buy,
    settleOffline,
  };
}
