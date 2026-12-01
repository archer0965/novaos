"use client";

/**
 * 重生短劇 · 純前端 LocalStorage 單機版
 * - 不呼叫 /api/rebirth-game/*
 * - 不依賴 Supabase
 * - 每秒依產出率累加並寫入 localStorage
 */

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

export const LOCAL_SOLO_SAVE_KEY = "novaos_game_save_v1";

const RATES = {
  wealth: 10,
  ghost: 8,
  beast: 9,
} as const;

type SoloSave = {
  displayName: string;
  realmStage: number;
  title: string;
  wealth: number;
  ghost: number;
  beast: number;
  prestigePoints: number;
  prestigeCount: number;
  monthCardDays: number;
  lastTickAt: number;
  slapCount: number;
};

const DEFAULT_SAVE: SoloSave = {
  displayName: "GCY Shop",
  realmStage: 1,
  title: "凡人社畜",
  wealth: 0,
  ghost: 0,
  beast: 0,
  prestigePoints: 0,
  prestigeCount: 0,
  monthCardDays: 0,
  lastTickAt: Date.now(),
  slapCount: 0,
};

function formatNum(n: number): string {
  if (!Number.isFinite(n) || n === 0) return "0";
  const abs = Math.abs(n);
  if (abs < 1000) return String(Math.floor(n));
  if (abs < 1e6) return `${(n / 1e3).toFixed(1).replace(/\.0$/, "")} K`;
  if (abs < 1e9) return `${(n / 1e6).toFixed(2).replace(/\.?0+$/, "")} M`;
  return n.toExponential(2);
}

function loadSave(): SoloSave {
  if (typeof window === "undefined") return { ...DEFAULT_SAVE };
  try {
    const raw = localStorage.getItem(LOCAL_SOLO_SAVE_KEY);
    if (!raw) {
      const fresh = { ...DEFAULT_SAVE, lastTickAt: Date.now() };
      localStorage.setItem(LOCAL_SOLO_SAVE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<SoloSave>;
    return {
      ...DEFAULT_SAVE,
      ...parsed,
      wealth: Math.max(0, Number(parsed.wealth) || 0),
      ghost: Math.max(0, Number(parsed.ghost) || 0),
      beast: Math.max(0, Number(parsed.beast) || 0),
      prestigePoints: Math.max(0, Number(parsed.prestigePoints) || 0),
      prestigeCount: Math.max(0, Math.floor(Number(parsed.prestigeCount) || 0)),
      monthCardDays: Math.max(0, Math.floor(Number(parsed.monthCardDays) || 0)),
      realmStage: Math.min(
        5,
        Math.max(1, Math.floor(Number(parsed.realmStage) || 1))
      ),
      title: String(parsed.title || DEFAULT_SAVE.title),
      displayName: String(parsed.displayName || DEFAULT_SAVE.displayName),
      lastTickAt: Number(parsed.lastTickAt) || Date.now(),
      slapCount: Math.max(0, Math.floor(Number(parsed.slapCount) || 0)),
    };
  } catch {
    return { ...DEFAULT_SAVE, lastTickAt: Date.now() };
  }
}

function persist(save: SoloSave) {
  try {
    localStorage.setItem(LOCAL_SOLO_SAVE_KEY, JSON.stringify(save));
  } catch {
    /* private mode / quota */
  }
}

function applyOfflineGain(save: SoloSave, now = Date.now()): SoloSave {
  const elapsed = Math.max(
    0,
    Math.min(72 * 3600, Math.floor((now - save.lastTickAt) / 1000))
  );
  if (elapsed <= 0) return { ...save, lastTickAt: now };
  return {
    ...save,
    wealth: save.wealth + RATES.wealth * elapsed,
    ghost: save.ghost + RATES.ghost * elapsed,
    beast: save.beast + RATES.beast * elapsed,
    lastTickAt: now,
  };
}

export function LocalSoloGame() {
  const [save, setSave] = useState<SoloSave | null>(null);
  const [shopOpen, setShopOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [burst, setBurst] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  // init from localStorage (+ catch-up offline seconds)
  useEffect(() => {
    const initial = applyOfflineGain(loadSave());
    persist(initial);
    setSave(initial);
  }, []);

  const saveReady = Boolean(save);
  // 1Hz tick
  useEffect(() => {
    if (!saveReady) return;
    const id = window.setInterval(() => {
      setSave((prev) => {
        if (!prev) return prev;
        const next: SoloSave = {
          ...prev,
          wealth: prev.wealth + RATES.wealth,
          ghost: prev.ghost + RATES.ghost,
          beast: prev.beast + RATES.beast,
          lastTickAt: Date.now(),
        };
        persist(next);
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [saveReady]);

  const total = useMemo(() => {
    if (!save) return 0;
    return save.wealth + save.ghost + save.beast;
  }, [save]);

  const totalRate = RATES.wealth + RATES.ghost + RATES.beast;

  function reloadFromStorage() {
    const next = applyOfflineGain(loadSave());
    persist(next);
    setSave(next);
    showToast("已從本機存檔重新載入");
  }

  function slap() {
    setSave((prev) => {
      if (!prev) return prev;
      const burstGain = totalRate * 12;
      const share = burstGain / 3;
      const next: SoloSave = {
        ...prev,
        wealth: prev.wealth + share,
        ghost: prev.ghost + share,
        beast: prev.beast + share,
        slapCount: prev.slapCount + 1,
        lastTickAt: Date.now(),
      };
      persist(next);
      setBurst(`+${formatNum(burstGain)}`);
      window.setTimeout(() => setBurst(null), 900);
      return next;
    });
  }

  function buyMonthCardLocal() {
    setSave((prev) => {
      if (!prev) return prev;
      if (prev.wealth < 500) {
        showToast("神豪資產不足（需 500）");
        return prev;
      }
      const next: SoloSave = {
        ...prev,
        wealth: prev.wealth - 500,
        monthCardDays: prev.monthCardDays + 30,
        lastTickAt: Date.now(),
      };
      persist(next);
      showToast("已開通本機月卡 30 天（單機示意）");
      setShopOpen(false);
      return next;
    });
  }

  function prestigeLocal() {
    setSave((prev) => {
      if (!prev) return prev;
      const score = prev.wealth + prev.ghost + prev.beast;
      if (score < 50_000) {
        showToast("綜合總分需達 50 K 才能轉生");
        return prev;
      }
      const gained = Math.max(1, Math.floor(Math.sqrt(score / 1000)));
      const next: SoloSave = {
        ...prev,
        wealth: 0,
        ghost: 0,
        beast: 0,
        prestigePoints: prev.prestigePoints + gained,
        prestigeCount: prev.prestigeCount + 1,
        lastTickAt: Date.now(),
      };
      persist(next);
      showToast(`轉生成功 +${gained} PP`);
      return next;
    });
  }

  if (!save) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#090d16] text-amber-200/80">
        載入本機存檔…
      </div>
    );
  }

  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-x-hidden text-slate-100">
      <AtmosphereBg />

      {/* Top bar */}
      <header className="sticky top-0 z-40 border-b border-amber-400/20 bg-[#090d16]/92 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-2 px-3 py-2.5 sm:px-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <h1 className="truncate font-serif text-lg font-bold tracking-wide text-amber-200 sm:text-xl">
                重生短劇
              </h1>
              <span className="rounded-full border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 text-[11px] text-amber-100">
                【{save.title}】
              </span>
            </div>
            <p className="mt-0.5 truncate text-[11px] text-white/55 sm:text-xs">
              {save.displayName} · 境界 {save.realmStage}/5 · PP{" "}
              {formatNum(save.prestigePoints)} · 轉生 {save.prestigeCount} 次 ·
              月卡{" "}
              {save.monthCardDays > 0 ? `${save.monthCardDays} 天` : "未開通"} ·
              +{totalRate}/秒
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
            <IconButton href="/" label="返回 NovaOS">
              <IconHome />
              <span className="hidden sm:inline">返回 NovaOS</span>
            </IconButton>
            <IconButton onClick={reloadFromStorage} label="重新載入存檔">
              <IconReload />
              <span className="hidden sm:inline">重新載入存檔</span>
            </IconButton>
            <IconButton onClick={() => setShopOpen(true)} label="商城" accent>
              <IconShop />
              <span className="hidden sm:inline">商城</span>
            </IconButton>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col gap-3 px-3 py-3 sm:gap-4 sm:px-4 sm:py-4">
        {/* Portrait */}
        <section className="relative overflow-hidden rounded-3xl border border-amber-400/25 bg-[#0e1424]/85 p-3 shadow-[0_0_40px_rgba(245,158,11,0.12)] sm:p-4">
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-stretch sm:gap-5">
            <div className="relative mx-auto w-full max-w-[220px] shrink-0 sm:mx-0 sm:w-[240px]">
              <PortraitCard title={save.title} stage={save.realmStage} />
              {burst ? (
                <p className="pointer-events-none absolute inset-x-0 top-1/3 text-center font-serif text-2xl font-bold text-amber-200 drop-shadow-[0_0_12px_rgba(245,158,11,0.8)] animate-pulse">
                  {burst}
                </p>
              ) : null}
            </div>
            <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.18em] text-amber-300/80">
                  NOVAOS · 純前端單機版
                </p>
                <h2 className="mt-1 font-serif text-2xl font-bold text-amber-50 sm:text-3xl">
                  萬界打臉現場
                </h2>
                <p className="mt-1 text-sm text-white/60">
                  存檔僅寫入瀏覽器 LocalStorage，不連線資料庫；重新整理也會保留進度。
                </p>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <ActionButton onClick={slap} primary>
                  猛擊打臉／系統簽到
                </ActionButton>
                <ActionButton onClick={prestigeLocal}>
                  轉生（需總分 50 K）
                </ActionButton>
              </div>
            </div>
          </div>
        </section>

        {/* Score cards */}
        <section className="grid grid-cols-2 gap-2 lg:grid-cols-4 lg:gap-3">
          <ScoreCard
            label="神豪資產"
            value={save.wealth}
            rate={RATES.wealth}
            tone="gold"
            icon={<IconWealth />}
          />
          <ScoreCard
            label="御鬼戰力"
            value={save.ghost}
            rate={RATES.ghost}
            tone="violet"
            icon={<IconGhost />}
          />
          <ScoreCard
            label="御獸評分"
            value={save.beast}
            rate={RATES.beast}
            tone="rose"
            icon={<IconBeast />}
          />
          <ScoreCard
            label="綜合總分"
            value={total}
            rate={totalRate}
            tone="sky"
            icon={<IconTotal />}
          />
        </section>

        <p className="pb-6 text-center text-[11px] text-white/35">
          LocalStorage key：{LOCAL_SOLO_SAVE_KEY} · 打臉次數 {save.slapCount}
        </p>
      </main>

      {toast ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
          <div className="rounded-full border border-amber-400/30 bg-[#12182a]/95 px-4 py-2 text-sm text-amber-50 shadow-lg">
            {toast}
          </div>
        </div>
      ) : null}

      {shopOpen ? (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 sm:items-center">
          <button
            type="button"
            aria-label="關閉商城"
            className="absolute inset-0"
            onClick={() => setShopOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-t-3xl border border-white/10 bg-[#0e1424] p-4 shadow-2xl sm:rounded-3xl sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-amber-200/70">本機商城</p>
                <h3 className="font-serif text-xl text-white">單機示意商品</h3>
              </div>
              <button
                type="button"
                className="rounded-lg px-2 py-1 text-white/60 hover:bg-white/10"
                onClick={() => setShopOpen(false)}
              >
                關閉
              </button>
            </div>
            <p className="mt-2 text-sm text-white/55">
              此為純前端示範：不呼叫綠界／伺服器。消耗本機神豪資產即可開通示意月卡。
            </p>
            <button
              type="button"
              onClick={buyMonthCardLocal}
              className="mt-4 flex w-full items-center justify-between rounded-2xl border border-violet-400/30 bg-violet-500/20 px-4 py-3 text-left text-violet-50 hover:bg-violet-500/30"
            >
              <span>
                <span className="block font-semibold">月卡 30 天</span>
                <span className="text-xs text-violet-100/70">
                  示意權益標記（單機）
                </span>
              </span>
              <span className="font-mono text-amber-200">500 神豪</span>
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* ——— UI atoms ——— */

function AtmosphereBg() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_#1a1430_0%,_#090d16_55%,_#07060f_100%)]" />
      <svg
        className="absolute inset-0 h-full w-full opacity-70"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id="g1" cx="20%" cy="30%" r="40%">
            <stop offset="0%" stopColor="#f59e0b33" />
            <stop offset="100%" stopColor="#f59e0b00" />
          </radialGradient>
          <radialGradient id="g2" cx="80%" cy="20%" r="35%">
            <stop offset="0%" stopColor="#8b5cf633" />
            <stop offset="100%" stopColor="#8b5cf600" />
          </radialGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#g1)" />
        <rect width="100%" height="100%" fill="url(#g2)" />
        {Array.from({ length: 36 }, (_, i) => (
          <circle
            key={i}
            cx={`${(i * 37) % 100}%`}
            cy={`${(i * 53) % 70}%`}
            r={(i % 3) + 0.6}
            fill="#fff"
            opacity={0.15 + (i % 5) * 0.08}
          >
            <animate
              attributeName="opacity"
              values="0.1;0.45;0.1"
              dur={`${3 + (i % 4)}s`}
              repeatCount="indefinite"
              begin={`${(i % 7) * 0.3}s`}
            />
          </circle>
        ))}
      </svg>
    </div>
  );
}

function PortraitCard({ title, stage }: { title: string; stage: number }) {
  return (
    <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-amber-400/35 bg-[#12101c] shadow-[0_0_28px_rgba(245,158,11,0.2)]">
      <svg
        viewBox="0 0 300 400"
        className="h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={`${title} 立繪`}
      >
        <defs>
          <linearGradient id="pbg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1e1730" />
            <stop offset="100%" stopColor="#0b0e18" />
          </linearGradient>
          <radialGradient id="ph" cx="50%" cy="32%" r="40%">
            <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="robe" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#c4a574" />
            <stop offset="100%" stopColor="#3a2a18" />
          </linearGradient>
        </defs>
        <rect width="300" height="400" fill="url(#pbg)" />
        <ellipse cx="150" cy="130" rx="110" ry="95" fill="url(#ph)">
          <animate
            attributeName="opacity"
            values="0.7;1;0.7"
            dur="3.2s"
            repeatCount="indefinite"
          />
        </ellipse>
        {/* body */}
        <path
          d="M90 380 C90 270 110 230 150 220 C190 230 210 270 210 380 Z"
          fill="url(#robe)"
        >
          <animateTransform
            attributeName="transform"
            type="translate"
            values="0 0; 0 -3; 0 0"
            dur="3.2s"
            repeatCount="indefinite"
          />
        </path>
        <ellipse cx="150" cy="228" rx="62" ry="18" fill="#f59e0b55" />
        {/* head */}
        <g>
          <animateTransform
            attributeName="transform"
            type="translate"
            values="0 0; 0 -4; 0 0"
            dur="3.2s"
            repeatCount="indefinite"
          />
          <circle cx="150" cy="150" r="42" fill="#f3e0c8" />
          <path
            d="M108 145 C112 100 135 88 150 86 C165 88 188 100 192 145 C172 120 160 118 150 118 C140 118 128 120 108 145 Z"
            fill="#1f1528"
          />
          <circle cx="136" cy="150" r="3.5" fill="#1f1528" />
          <circle cx="164" cy="150" r="3.5" fill="#1f1528" />
          <path
            d="M138 168 Q150 176 162 168"
            stroke="#b08968"
            strokeWidth="2"
            fill="none"
          />
          {/* ID badge */}
          <rect
            x="128"
            y="210"
            width="44"
            height="28"
            rx="4"
            fill="#f8fafc"
            stroke="#94a3b8"
          />
          <text
            x="150"
            y="228"
            textAnchor="middle"
            fontSize="10"
            fill="#334155"
            fontFamily="system-ui,sans-serif"
          >
            ID
          </text>
        </g>
        <rect
          x="40"
          y="24"
          width="220"
          height="36"
          rx="10"
          fill="#00000066"
          stroke="#f59e0b66"
        />
        <text
          x="150"
          y="48"
          textAnchor="middle"
          fontSize="16"
          fontWeight="700"
          fill="#ffe8a3"
          fontFamily="system-ui,sans-serif"
        >
          境界 {stage}/5 · {title}
        </text>
      </svg>
    </div>
  );
}

function ScoreCard({
  label,
  value,
  rate,
  tone,
  icon,
}: {
  label: string;
  value: number;
  rate: number;
  tone: "gold" | "violet" | "rose" | "sky";
  icon: ReactNode;
}) {
  const ring =
    tone === "gold"
      ? "border-amber-400/35 shadow-[0_0_20px_rgba(245,158,11,0.15)]"
      : tone === "violet"
        ? "border-violet-400/35 shadow-[0_0_20px_rgba(139,92,246,0.15)]"
        : tone === "rose"
          ? "border-rose-400/35 shadow-[0_0_20px_rgba(244,63,94,0.15)]"
          : "border-sky-400/35 shadow-[0_0_20px_rgba(56,189,248,0.15)]";
  const wash =
    tone === "gold"
      ? "from-amber-500/20"
      : tone === "violet"
        ? "from-violet-500/20"
        : tone === "rose"
          ? "from-rose-500/20"
          : "from-sky-500/20";

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border bg-[#0c1220]/90 p-3",
        ring
      )}
    >
      <div
        className={cn(
          "pointer-events-none absolute inset-0 bg-gradient-to-br to-transparent",
          wash
        )}
      />
      <div className="relative flex items-start gap-2.5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-black/30">
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-[11px] text-white/60">{label}</p>
          <p className="mt-0.5 font-serif text-xl font-semibold tabular-nums text-white">
            {formatNum(value)}
          </p>
          <p className="mt-0.5 text-[11px] tabular-nums text-white/45">
            +{rate}/秒
          </p>
        </div>
      </div>
    </div>
  );
}

function IconButton({
  children,
  onClick,
  href,
  label,
  accent,
}: {
  children: ReactNode;
  onClick?: () => void;
  href?: string;
  label: string;
  accent?: boolean;
}) {
  const className = cn(
    "inline-flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium transition",
    accent
      ? "border-violet-400/40 bg-violet-500/80 text-white hover:bg-violet-400"
      : "border-white/15 bg-black/25 text-white/85 hover:bg-white/10"
  );
  if (href) {
    return (
      <Link href={href} className={className} aria-label={label}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} className={className} aria-label={label}>
      {children}
    </button>
  );
}

function ActionButton({
  children,
  onClick,
  primary,
}: {
  children: ReactNode;
  onClick: () => void;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-2xl px-4 py-3 text-sm font-bold transition",
        primary
          ? "bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-[0_0_24px_rgba(245,158,11,0.35)] hover:from-amber-300 hover:to-orange-400"
          : "border border-amber-400/30 bg-amber-400/10 text-amber-50 hover:bg-amber-400/20"
      )}
    >
      {children}
    </button>
  );
}

function IconHome() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function IconReload() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M20 12a8 8 0 1 1-2.3-5.6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M20 4v6h-6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function IconShop() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M6 8h12l-1.2 11H7.2L6 8Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M9 8V7a3 3 0 0 1 6 0v1"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
function IconWealth() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="#fbbf24" strokeWidth="1.6" />
      <text
        x="12"
        y="16"
        textAnchor="middle"
        fontSize="11"
        fontWeight="800"
        fill="#fde68a"
        fontFamily="system-ui,sans-serif"
      >
        ¥
      </text>
    </svg>
  );
}
function IconGhost() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 3c-4 0-7 3-7 7v8l2-1.5L9.5 18 12 16.5 14.5 18 17 16.5 19 18v-8c0-4-3-7-7-7Z"
        fill="#c4b5fd"
        opacity="0.9"
      />
      <circle cx="9.5" cy="11" r="1.2" fill="#2e1065" />
      <circle cx="14.5" cy="11" r="1.2" fill="#2e1065" />
    </svg>
  );
}
function IconBeast() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="13" r="7" fill="#fda4af" />
      <path d="M6 9 4 4l5 3" fill="#fb7185" />
      <path d="M18 9 20 4l-5 3" fill="#fb7185" />
      <circle cx="9.5" cy="13" r="1.1" fill="#881337" />
      <circle cx="14.5" cy="13" r="1.1" fill="#881337" />
    </svg>
  );
}
function IconTotal() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 4 20 18H4L12 4Z"
        stroke="#7dd3fc"
        strokeWidth="1.6"
        fill="#e0f2fe"
        fillOpacity="0.35"
      />
    </svg>
  );
}
