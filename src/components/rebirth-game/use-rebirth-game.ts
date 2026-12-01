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
  isZeroAssetShellState,
  levelsMap,
  listBreakthroughRequirements,
  productionRate,
  prestigeMultiplierFromPoints,
  rebirthGameLoginPath,
  REBIRTH_GAME_API_PREFIX,
  remainingFreeBoosts,
  resolveBuffMultiplier,
  realmTitle,
  spendPpOnTalent,
  talentMultiplier,
  totalAssets,
  totalProductionPerSecond,
  TRACK_IDS,
  TRACK_LABELS,
  TRIGGER_BURST_SECONDS,
  createDefaultGachaState,
  formatClientActionError,
  hasLocalTermsAck,
  normalizeGachaState,
  performSummon,
  setLocalTermsAck,
  upgradeCost,
  withStarterAssets,
  type GachaPoolId,
  type GameProfileRow,
  type SummonPullResult,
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
  GUEST_BACKUP_KEY,
  persistGuestSave,
  readGuestSaveRaw,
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
    const raw = readGuestSaveRaw();
    if (!raw) return defaultSave(displayName);
    const parsed = JSON.parse(raw) as LocalSave;
    const mergedState = {
      ...createDefaultGameState(),
      ...parsed.state,
    };
    // 舊版空殼存檔（全 0）補發新手資產，避免進站全 0
    const healed = withStarterAssets(mergedState);
    return {
      ...defaultSave(displayName),
      ...parsed,
      state: healed,
      talents: parsed.talents || { wealth: 0, ghost: 0, beast: 0 },
      displayName: parsed.displayName || displayName?.trim() || "旅人",
    };
  } catch {
    return defaultSave(displayName);
  }
}

function profileToSave(p: GameProfileRow, fallbackName: string): LocalSave {
  // 雲端舊空殼（全 0）前端也先補新手包，避免畫面卡 0；伺服器 ensure 會持久化
  const state =
    p.prestige_count === 0 &&
    p.prestige_points === 0 &&
    isZeroAssetShellState(p.game_state)
      ? withStarterAssets(p.game_state)
      : p.game_state;
  return {
    displayName: p.display_name || fallbackName,
    realmStage: p.realm_stage,
    title: p.title,
    prestigeCount: p.prestige_count,
    prestigePoints: p.prestige_points,
    talents: p.talent_levels,
    state,
    adFreeExpiresAt: p.ad_free_expires_at,
    seasonPassActive: p.season_pass_active,
  };
}

type ServerAction =
  | "settle_offline"
  | "free_boost"
  | "upgrade"
  | "prestige"
  | "breakthrough"
  | "talent"
  | "trigger"
  | "summon"
  | "ack_terms";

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
  const [rulesOpen, setRulesOpen] = useState(false);
  const [rulesRequireAck, setRulesRequireAck] = useState(false);
  const [termsAcked, setTermsAcked] = useState(false);
  const [lastPulls, setLastPulls] = useState<SummonPullResult[] | null>(null);
  const [actionPending, setActionPending] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [lastBurstText, setLastBurstText] = useState<string | null>(null);
  const settledOnce = useRef(false);
  const triggerLock = useRef(false);
  const mergeAttempted = useRef(false);
  const termsPrompted = useRef(false);
  const openingSeeded = useRef(false);
  const cloudErrorToasted = useRef(false);

  const pushEvent = useCallback((event: DramaEvent) => {
    setEvents((prev) => [event, ...prev].slice(0, 24));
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
      setFloats((prev) => [...prev, item].slice(-6));
      window.setTimeout(() => {
        setFloats((prev) => prev.filter((f) => f.id !== id));
      }, 1100);
    },
    []
  );

  const applyServerProfile = useCallback(
    (profile: GameProfileRow, fallbackName: string) => {
      const next = profileToSave(profile, fallbackName);
      setSave(next);
      persistGuestSave(next);
      if (next.state.authority?.termsAckedAt || hasLocalTermsAck()) {
        setTermsAcked(true);
      }
      return next;
    },
    []
  );

  const flushGuestProgress = useCallback(() => {
    if (!save) {
      const local = loadLocal(input.initialDisplayName);
      persistGuestSave(local);
      return local;
    }
    persistGuestSave(save);
    return save;
  }, [save, input.initialDisplayName]);

  const goToLogin = useCallback(() => {
    flushGuestProgress();
    window.location.href = rebirthGameLoginPath();
  }, [flushGuestProgress]);

  const runServerAction = useCallback(
    async (
      action: ServerAction,
      extras?: {
        track?: TrackId;
        claimDouble?: boolean;
        pool?: GachaPoolId;
        count?: 1 | 10;
      }
    ) => {
      const res = await fetch(`${REBIRTH_GAME_API_PREFIX}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          track: extras?.track,
          claimDouble: extras?.claimDouble,
          pool: extras?.pool,
          count: extras?.count,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        code?: string;
        detail?: string;
        profile?: GameProfileRow;
        result?: Record<string, unknown>;
      };
      if (!res.ok) {
        const message = formatClientActionError(data);
        setCloudError(message);
        const err = new Error(message) as Error & { code?: string };
        err.code = data.code;
        throw err;
      }
      setCloudError(null);
      if (data.profile) {
        applyServerProfile(
          data.profile,
          input.initialDisplayName || "旅人"
        );
      }
      return data as {
        result: Record<string, unknown>;
        profile: GameProfileRow;
      };
    },
    [applyServerProfile, input.initialDisplayName]
  );

  const applyLocalTriggerBurst = useCallback(() => {
    setSave((prev) => {
      if (!prev) return prev;
      const burst =
        totalProductionPerSecond({
          levels: levelsMap(prev.state),
          talents: prev.talents,
          prestigePoints: prev.prestigePoints,
          seasonPassActive: prev.seasonPassActive,
        }) * TRIGGER_BURST_SECONDS;
      const share = burst / TRACK_IDS.length;
      const track = TRACK_IDS[Math.floor(Math.random() * TRACK_IDS.length)]!;
      const text = `+${formatBigNumber(burst)}`;
      setLastBurstText(text);
      queueMicrotask(() => {
        pushFloat(text, track);
        pushEvent(createDramaEvent(track === "wealth" ? "trigger" : track));
      });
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
  }, [pushEvent, pushFloat]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const local = loadLocal(input.initialDisplayName);
      if (!authenticated) {
        if (!cancelled) {
          setSave(local);
        }
        return;
      }

      try {
        // 登入後立刻合併訪客進度（尚未合併且訪客≥雲端時匯入；不覆蓋較新的雲端）
        if (!mergeAttempted.current) {
          mergeAttempted.current = true;
          // 確保用最新本地／備份送出，避免導向登入前未寫入的進度遺失
          persistGuestSave(local);
          const mergeRes = await fetch(`${REBIRTH_GAME_API_PREFIX}/merge`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              displayName: local.displayName,
              realmStage: local.realmStage,
              title: local.title,
              prestigeCount: local.prestigeCount,
              prestigePoints: local.prestigePoints,
              talents: local.talents,
              state: local.state,
            }),
          });
          const mergeData = await mergeRes.json();
          if (mergeRes.ok && mergeData.profile) {
            if (!cancelled) {
              setCloudError(null);
              applyServerProfile(
                mergeData.profile as GameProfileRow,
                input.initialDisplayName || "旅人"
              );
              if (mergeData.merged) {
                try {
                  localStorage.removeItem(GUEST_BACKUP_KEY);
                } catch {
                  /* ignore */
                }
              }
              pushEvent(
                createDramaEvent("system", {
                  title: mergeData.merged ? "本地進度已合併" : "雲端存檔為準",
                  body: String(mergeData.message || "已載入伺服器存檔"),
                })
              );
            }
            return;
          }
          // 合併失敗：保留訪客本地，不拿空雲端覆蓋
          if (!cancelled) {
            const message = formatClientActionError(mergeData);
            setCloudError(message);
            setSave(local);
            persistGuestSave(local);
            pushEvent(
              createDramaEvent("system", {
                title: "合併暫緩 · 本地可玩",
                body: `${message}。已保留本地試玩進度，打臉仍可繼續。`,
              })
            );
            if (!cloudErrorToasted.current) {
              cloudErrorToasted.current = true;
              toast.error(message);
            }
          }
          return;
        }

        const res = await fetch(`${REBIRTH_GAME_API_PREFIX}/profile`);
        const data = await res.json();
        if (data.authenticated && data.profile) {
          if (!cancelled) {
            applyServerProfile(
              data.profile as GameProfileRow,
              input.initialDisplayName || "旅人"
            );
            pushEvent(
              createDramaEvent("system", {
                title: "雲端存檔已載入",
                body: "關鍵動作改由伺服器校驗，防止竄改排行榜。",
              })
            );
          }
          return;
        }
      } catch {
        /* fall through */
      }
      if (!cancelled) {
        setSave(local);
        persistGuestSave(local);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    authenticated,
    applyServerProfile,
    input.initialDisplayName,
    pushEvent,
  ]);

  useEffect(() => {
    if (!save) return;
    // 訪客：本地＋備份持久化。登入後仍鏡像伺服器存檔，方便離線顯示
    persistGuestSave(save);
  }, [save]);

  useEffect(() => {
    if (!save || termsPrompted.current) return;
    const serverAck = Boolean(save.state.authority?.termsAckedAt);
    const localAck = hasLocalTermsAck();
    const acked = serverAck || localAck;
    setTermsAcked(acked);
    termsPrompted.current = true;
    if (!acked) {
      setRulesRequireAck(true);
      setRulesOpen(true);
    }
  }, [save]);

  const settleOfflineLocal = useCallback(
    (claimDouble = false, opts?: { quiet?: boolean }) => {
      setSave((prev) => {
        if (!prev) return prev;
        const result = computeOfflineEarnings({
          state: prev.state,
          talents: prev.talents,
          prestigePoints: prev.prestigePoints,
          seasonPassActive: prev.seasonPassActive,
          adFreeActive: isAdFreeActive(prev.adFreeExpiresAt),
          claimDouble,
          enforceServerCaps: true,
        });
        if (result.gainedTotal > 0) {
          pushFloat(
            `+${formatBigNumber(result.gainedTotal)}${
              result.doubleClaim ? " 雙倍" : ""
            }`,
            "boost"
          );
          pushEvent(
            createDramaEvent("boost", {
              title: result.doubleClaim ? "雙倍離線收益" : "離線收益結算",
              body: `掛機結算獲得 ${formatBigNumber(result.gainedTotal)}`,
            })
          );
          if (!opts?.quiet) {
            toast.success(`結算 ${formatBigNumber(result.gainedTotal)}`);
          }
        } else if (!opts?.quiet) {
          toast.message("目前沒有可結算的離線收益");
        }
        return { ...prev, state: result.state };
      });
    },
    [pushEvent, pushFloat]
  );

  const settleOffline = useCallback(
    async (claimDouble = false, opts?: { auto?: boolean }) => {
      if (!authenticated) {
        settleOfflineLocal(claimDouble);
        return;
      }
      try {
        if (!opts?.auto) setActionPending(true);
        const data = await runServerAction("settle_offline", { claimDouble });
        const gained = Number(data.result.gainedTotal) || 0;
        if (gained > 0) {
          pushFloat(
            `+${formatBigNumber(gained)}${
              data.result.doubleClaim ? " 雙倍" : ""
            }`,
            "boost"
          );
          pushEvent(
            createDramaEvent("boost", {
              title: data.result.doubleClaim
                ? "雙倍離線收益（伺服器）"
                : "離線收益結算（伺服器）",
              body: `依伺服器時間結算 ${formatBigNumber(gained)}`,
            })
          );
          toast.success(`結算 ${formatBigNumber(gained)}`);
        } else if (!opts?.auto) {
          toast.message("目前沒有可結算的離線收益");
        }
      } catch (error) {
        // 伺服器失敗時不卡死：本地結算 + 診斷訊息
        settleOfflineLocal(claimDouble, { quiet: Boolean(opts?.auto) });
        const message =
          error instanceof Error ? error.message : "結算失敗";
        setCloudError(message);
        if (!opts?.auto || !cloudErrorToasted.current) {
          cloudErrorToasted.current = true;
          toast.error(message);
        }
      } finally {
        if (!opts?.auto) setActionPending(false);
      }
    },
    [
      authenticated,
      pushEvent,
      pushFloat,
      runServerAction,
      settleOfflineLocal,
    ]
  );

  useEffect(() => {
    if (!save || settledOnce.current) return;
    settledOnce.current = true;
    // 略延遲：等 merge／profile 寫入 lastActionAt 後再結算，並讓空殼補包先生效
    const t = window.setTimeout(() => {
      void settleOffline(false, { auto: true });
    }, 400);
    return () => window.clearTimeout(t);
  }, [save, settleOffline]);

  // 軟累積：每秒把 +N/秒 反映到畫面，避免「產出有數字、資產卡 0」的錯覺
  // 以 lastSettledAt 為錨，不改動權威存檔；真正入帳仍靠 settle／打臉／加速
  const [accrualTick, setAccrualTick] = useState(0);
  const saveReady = Boolean(save);
  useEffect(() => {
    if (!saveReady) return;
    const id = window.setInterval(() => {
      setAccrualTick((n) => n + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [saveReady]);

  const viewSave = useMemo(() => {
    if (!save) return null;
    void accrualTick;
    const ratesNow = {
      wealth: productionRate({
        track: "wealth",
        level: save.state.wealthLevel,
        prestigeMultiplier: prestigeMultiplierFromPoints(save.prestigePoints),
        buffMultiplier: resolveBuffMultiplier({
          seasonPassActive: save.seasonPassActive,
        }) * talentMultiplier(save.talents, "wealth"),
      }),
      ghost: productionRate({
        track: "ghost",
        level: save.state.ghostLevel,
        prestigeMultiplier: prestigeMultiplierFromPoints(save.prestigePoints),
        buffMultiplier: resolveBuffMultiplier({
          seasonPassActive: save.seasonPassActive,
        }) * talentMultiplier(save.talents, "ghost"),
      }),
      beast: productionRate({
        track: "beast",
        level: save.state.beastLevel,
        prestigeMultiplier: prestigeMultiplierFromPoints(save.prestigePoints),
        buffMultiplier: resolveBuffMultiplier({
          seasonPassActive: save.seasonPassActive,
        }) * talentMultiplier(save.talents, "beast"),
      }),
    };
    const last = Date.parse(save.state.lastSettledAt);
    const elapsedSec = Number.isFinite(last)
      ? Math.max(0, (Date.now() - last) / 1000)
      : 0;
    // 軟顯示上限 2 小時，避免長掛機數字膨脹過頭（真實結算仍走 offline 公式）
    const soft = Math.min(elapsedSec, 2 * 3600);
    if (soft < 0.5) return save;
    return {
      ...save,
      state: {
        ...save.state,
        wealthAssets: save.state.wealthAssets + ratesNow.wealth * soft,
        ghostAssets: save.state.ghostAssets + ratesNow.ghost * soft,
        beastAssets: save.state.beastAssets + ratesNow.beast * soft,
      },
    };
  }, [save, accrualTick]);

  useEffect(() => {
    if (!save || openingSeeded.current) return;
    openingSeeded.current = true;
    pushEvent(
      createDramaEvent("system", {
        title: "萬界開幕",
        body: "短劇現場連線——點下方「猛擊打臉」立刻爆出神豪／御鬼／御獸高光。",
      })
    );
    pushEvent(createDramaEvent("wealth"));
    pushEvent(createDramaEvent("ghost"));
    pushEvent(createDramaEvent("beast"));
  }, [save, pushEvent]);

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
    const check = canPrestige({
      state: save.state,
      talents: save.talents,
    });
    const withTalent = computePrestigePoints(
      totalAssets(save.state),
      save.talents
    );
    return { ...check, pointsWithTalent: withTalent };
  }, [save]);

  async function upgrade(track: TrackId) {
    if (authenticated) {
      try {
        setActionPending(true);
        const data = await runServerAction("upgrade", { track });
        const level = Number(data.result.level) || 0;
        const cost = Number(data.result.cost) || 0;
        pushEvent(upgradeEvent(track, level, cost));
        pushFloat(`Lv.${level}`, track);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "升級失敗");
      } finally {
        setActionPending(false);
      }
      return;
    }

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

  async function onBoost() {
    if (authenticated) {
      try {
        setActionPending(true);
        const data = await runServerAction("free_boost");
        const gained = Number(data.result.gainedTotal) || 0;
        pushFloat(`+${formatBigNumber(gained)}`, "boost");
        pushEvent(
          createDramaEvent("boost", {
            title:
              data.result.source === "season_pass"
                ? "通行證加速（伺服器）"
                : "每日免費加速（伺服器）",
            body: `快轉短劇，瞬間灌入 ${formatBigNumber(gained)}`,
          })
        );
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "無法加速");
      } finally {
        setActionPending(false);
      }
      return;
    }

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
    void settleOffline(true);
  }

  async function onTrigger() {
    if (triggerLock.current || !save || actionPending) return;
    triggerLock.current = true;
    window.setTimeout(() => {
      triggerLock.current = false;
    }, 450);

    if (authenticated) {
      try {
        const data = await runServerAction("trigger");
        const gained = Number(data.result.gainedTotal) || 0;
        const track =
          TRACK_IDS[Math.floor(Math.random() * TRACK_IDS.length)]!;
        const text = `+${formatBigNumber(gained)}`;
        setLastBurstText(text);
        pushFloat(text, track);
        pushEvent(createDramaEvent(track === "wealth" ? "trigger" : track));
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "打臉失敗";
        const code =
          error && typeof error === "object" && "code" in error
            ? String((error as { code?: string }).code || "")
            : "";
        // 節流：不吃本地；基建錯誤：本地 fallback 保爽感
        if (/過快|上限|RATE_LIMIT/.test(message) || code === "RATE_LIMIT") {
          return;
        }
        applyLocalTriggerBurst();
        if (!cloudErrorToasted.current) {
          cloudErrorToasted.current = true;
          toast.error(`${message}（已改本地打臉，稍後可再同步）`);
        }
      }
      return;
    }

    applyLocalTriggerBurst();
  }

  async function onPrestige() {
    if (authenticated) {
      try {
        setActionPending(true);
        const data = await runServerAction("prestige");
        const gained = Number(data.result.gainedPoints) || 0;
        pushFloat(`+${gained} PP`, "prestige");
        pushEvent(
          createDramaEvent("prestige", {
            body: `二次重生成功，獲得轉生點 ${gained}（伺服器校驗）。`,
          })
        );
        toast.success(`轉生成功 +${gained} PP`);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "無法轉生");
      } finally {
        setActionPending(false);
      }
      return;
    }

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

  async function onBreakthrough() {
    if (authenticated) {
      try {
        setActionPending(true);
        const data = await runServerAction("breakthrough");
        const title = String(data.result.title || "新境界");
        const stage = Number(data.result.realmStage) || 0;
        pushFloat(title, "breakthrough");
        pushEvent(
          createDramaEvent("breakthrough", {
            body: `突破至「${title}」（階段 ${stage}/5，伺服器校驗）`,
          })
        );
        toast.success(`突破成功：${title}`);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "無法突破");
      } finally {
        setActionPending(false);
      }
      return;
    }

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

  async function onTalent(track: TrackId) {
    if (authenticated) {
      try {
        setActionPending(true);
        const data = await runServerAction("talent", { track });
        const level = Number(data.result.level) || 0;
        const cost = Number(data.result.cost) || 0;
        pushFloat(`${TRACK_LABELS[track]} Lv.${level}`, "talent");
        pushEvent(
          createDramaEvent("talent", {
            body: `消耗 ${cost} PP，${TRACK_LABELS[track]}天賦升至 Lv.${level}（伺服器）`,
          })
        );
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "天賦升級失敗");
      } finally {
        setActionPending(false);
      }
      return;
    }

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
      // 重新拉取伺服器權威存檔；必要時再嘗試一次合併（已合併則伺服器為準）
      const mergeRes = await fetch(`${REBIRTH_GAME_API_PREFIX}/merge`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: save.displayName,
          realmStage: save.realmStage,
          title: save.title,
          prestigeCount: save.prestigeCount,
          prestigePoints: save.prestigePoints,
          talents: save.talents,
          state: save.state,
        }),
      });
      const mergeData = (await mergeRes.json().catch(() => ({}))) as {
        error?: string;
        code?: string;
        detail?: string;
        merged?: boolean;
        profile?: GameProfileRow;
      };
      if (!mergeRes.ok) {
        throw new Error(formatClientActionError(mergeData));
      }
      if (!mergeData.profile) {
        // merge 異常時退回 profile GET
        const profileRes = await fetch(`${REBIRTH_GAME_API_PREFIX}/profile`);
        const profileData = (await profileRes.json().catch(() => ({}))) as {
          error?: string;
          code?: string;
          detail?: string;
          profile?: GameProfileRow;
        };
        if (!profileRes.ok || !profileData.profile) {
          throw new Error(
            formatClientActionError(
              profileData.error ? profileData : { error: "無法載入伺服器存檔" }
            )
          );
        }
        applyServerProfile(profileData.profile, save.displayName);
        setCloudError(null);
        toast.success("已重新載入伺服器存檔");
        return;
      }
      applyServerProfile(mergeData.profile, save.displayName);
      setCloudError(null);
      // 載入後再結算一次離線收益，讓 +N/秒 真正寫入資產
      await settleOffline(false, { auto: true });
      toast.success(
        mergeData.merged
          ? "已合併本地進度，之後以伺服器為準"
          : "已重新載入伺服器存檔"
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "同步失敗";
      setCloudError(message);
      toast.error(message);
    } finally {
      setSyncing(false);
    }
  }

  async function acknowledgeTerms() {
    const iso = new Date().toISOString();
    setLocalTermsAck(iso);
    setTermsAcked(true);
    setRulesRequireAck(false);
    if (!authenticated) {
      setSave((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          state: {
            ...prev.state,
            authority: {
              ...(prev.state.authority || {}),
              termsAckedAt: iso,
            },
          },
        };
      });
      return;
    }
    try {
      await runServerAction("ack_terms");
    } catch {
      /* local ack 已寫入；伺服器失敗可稍後再試 */
    }
  }

  async function summon(
    pool: GachaPoolId,
    count: 1 | 10
  ): Promise<SummonPullResult[] | null> {
    if (authenticated) {
      try {
        setActionPending(true);
        const data = await runServerAction("summon", { pool, count });
        const pulls = (data.result.pulls as Array<Record<string, unknown>> | undefined)?.map(
          (p) =>
            ({
              unit: {
                id: String(p.id),
                pool,
                rarity: p.rarity as SummonPullResult["rarity"],
                name: String(p.name),
                blurb: "",
              },
              rarity: p.rarity as SummonPullResult["rarity"],
              newStars: Number(p.stars) || 1,
              isNew: Boolean(p.isNew),
              pityForced: (p.pityForced as SummonPullResult["pityForced"]) || "none",
            }) satisfies SummonPullResult
        );
        setLastPulls(pulls || null);
        const ur = pulls?.filter((p) => p.rarity === "UR").length || 0;
        const ssr = pulls?.filter((p) => p.rarity === "SSR").length || 0;
        toast.success(
          ur > 0
            ? `召喚完成：UR ×${ur}`
            : ssr > 0
              ? `召喚完成：SSR ×${ssr}`
              : "召喚完成"
        );
        pushEvent(
          createDramaEvent("system", {
            title: pool === "ghost" ? "御鬼召喚" : "御獸召喚",
            body: `${count === 10 ? "十連" : "單抽"}完成；保底 SSR ${data.result.pity_ssr_count}/${30}、UR ${data.result.pity_ur_count}/${90}`,
          })
        );
        return pulls || null;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "召喚失敗");
        return null;
      } finally {
        setActionPending(false);
      }
    }

    // Guest path: compute pulls synchronously so summon animation can reveal immediately.
    const prev = save;
    if (!prev) return null;
    const gacha = normalizeGachaState(
      prev.state.gacha ?? createDefaultGachaState()
    );
    try {
      const batch = performSummon({ poolId: pool, count, gacha });
      const assets =
        pool === "ghost" ? prev.state.ghostAssets : prev.state.beastAssets;
      if (assets < batch.cost) {
        toast.error("資產不足，無法召喚");
        return null;
      }
      const nextState = {
        ...prev.state,
        ghostAssets:
          pool === "ghost"
            ? prev.state.ghostAssets - batch.cost
            : prev.state.ghostAssets,
        beastAssets:
          pool === "beast"
            ? prev.state.beastAssets - batch.cost
            : prev.state.beastAssets,
        gacha: { ...gacha, [pool]: batch.pool },
      };
      setSave({ ...prev, state: nextState });
      setLastPulls(batch.pulls);
      toast.success("本地召喚完成（登入後會合併圖鑑）");
      return batch.pulls;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "召喚失敗");
      return null;
    }
  }

  async function buy(
    sku: "ad_free_monthly" | "season_pass" | "daily_pack",
    amount?: number
  ) {
    if (!termsAcked && !hasLocalTermsAck()) {
      setRulesRequireAck(true);
      setRulesOpen(true);
      toast.message("請先確認遊戲規則與付費須知");
      return;
    }
    if (!authenticated) {
      toast.message("購買商品請先登入母站帳號");
      goToLogin();
      return;
    }
    setBuying(sku);
    try {
      if (sku === "daily_pack") {
        const check = await fetch(`${REBIRTH_GAME_API_PREFIX}/action`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "check_daily_pack" }),
        });
        const checkData = await check.json();
        if (!check.ok) throw new Error(checkData.error || "無法檢查限購資格");
        if (checkData.result && checkData.result.ok === false) {
          throw new Error(checkData.result.reason || "今日已達限購上限");
        }
      }

      const res = await fetch(`${REBIRTH_GAME_API_PREFIX}/checkout`, {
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
        flushGuestProgress();
        window.location.href = data.loginPath || rebirthGameLoginPath();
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
    // 畫面用含軟累積的 viewSave；寫入仍走內部權威 save
    save: viewSave || save,
    rates,
    totalRate,
    events,
    floats,
    syncing,
    buying,
    shopOpen,
    setShopOpen,
    actionPending,
    cloudError,
    lastBurstText,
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
    flushGuestProgress,
    goToLogin,
    summon,
    lastPulls,
    rulesOpen,
    setRulesOpen,
    rulesRequireAck,
    setRulesRequireAck,
    termsAcked,
    acknowledgeTerms,
    openRules: (requireAck = false) => {
      setRulesRequireAck(requireAck);
      setRulesOpen(true);
    },
  };
}
