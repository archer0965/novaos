"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Calculator,
  Check,
  CheckSquare,
  Download,
  History,
  Link2,
  Loader2,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import {
  CALC_EXAMPLES,
  calculateShopping,
  calculateSidehustle,
  calculateSubscription,
  type CalculatorKind,
  type ShoppingInput,
  type SidehustleInput,
  type SubscriptionInput,
} from "@/lib/calculators";
import { buildActionChecklist } from "@/lib/calcboom/actions";
import {
  CALCBOOM_PRODUCT,
  CALCBOOM_UNLOCK_PRICE,
} from "@/lib/calcboom/constants";
import { buildSensitivityReport } from "@/lib/calcboom/sensitivity";
import {
  calcboomAuthHref,
  calcboomShareUrl,
  defaultCalcboomDraft,
  draftToPath,
  hasCalcboomStateParams,
  loadDraftFromSession,
  parseDraftFromSearchParams,
  saveDraftToSession,
  type CalcboomDraft,
} from "@/lib/calcboom/state";
import { CalcBoomDisclaimer } from "@/components/calculators/CalcBoomDisclaimer";
import { NumberField } from "@/components/calculators/NumberField";
import { ResultMetrics } from "@/components/calculators/ResultMetrics";
import { SensitivityPanel } from "@/components/calculators/SensitivityPanel";
import { UnlockModal } from "@/components/calculators/UnlockModal";
import { ShareCard } from "@/components/share/ShareCard";
import { ThreadsCopyBlock } from "@/components/share/ThreadsCopy";
import { Button } from "@/components/ui/button";
import { RATING_META } from "@/lib/calculators/types";
import { cn } from "@/lib/utils";

const TABS: { id: CalculatorKind; label: string; short: string }[] = [
  { id: "shopping", label: "網購／代購", short: "網購" },
  { id: "sidehustle", label: "副業時薪", short: "副業" },
  { id: "subscription", label: "訂閱成本", short: "訂閱" },
];

const SCENARIO_PILLS: {
  kind: CalculatorKind;
  label: string;
  hint: string;
}[] = [
  {
    kind: "shopping",
    label: CALC_EXAMPLES.shopping.label,
    hint: CALC_EXAMPLES.shopping.blurb,
  },
  {
    kind: "sidehustle",
    label: CALC_EXAMPLES.sidehustle.label,
    hint: CALC_EXAMPLES.sidehustle.blurb,
  },
  {
    kind: "subscription",
    label: CALC_EXAMPLES.subscription.label,
    hint: CALC_EXAMPLES.subscription.blurb,
  },
];

function buildDraft(
  kind: CalculatorKind,
  shopping: ShoppingInput,
  sidehustle: SidehustleInput,
  subscription: SubscriptionInput
): CalcboomDraft {
  return { kind, shopping, sidehustle, subscription };
}

export function CalcBoomApp() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const cardRef = useRef<HTMLDivElement>(null);
  const workbenchRef = useRef<HTMLDivElement>(null);
  const hydratedRef = useRef(false);
  const skipNextUrlWrite = useRef(false);

  const initial = defaultCalcboomDraft();
  const [kind, setKind] = useState<CalculatorKind>(initial.kind);
  const [shopping, setShopping] = useState<ShoppingInput>(initial.shopping);
  const [sidehustle, setSidehustle] = useState<SidehustleInput>(
    initial.sidehustle
  );
  const [subscription, setSubscription] = useState<SubscriptionInput>(
    initial.subscription
  );
  const [authenticated, setAuthenticated] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [activePill, setActivePill] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const draft = useMemo(
    () => buildDraft(kind, shopping, sidehustle, subscription),
    [kind, shopping, sidehustle, subscription]
  );

  const loginHref = useMemo(() => calcboomAuthHref(draft, "login"), [draft]);

  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;

    const fromUrl = hasCalcboomStateParams(searchParams)
      ? parseDraftFromSearchParams(searchParams)
      : null;
    const fromSession = loadDraftFromSession();
    const next = fromUrl || fromSession || defaultCalcboomDraft();

    skipNextUrlWrite.current = true;
    setKind(next.kind);
    setShopping(next.shopping);
    setSidehustle(next.sidehustle);
    setSubscription(next.subscription);
    saveDraftToSession(next);

    if (fromUrl) {
      toast.message("已還原分享／回跳的計算狀態", {
        description: "可直接調整數值重新計算",
      });
    } else if (fromSession && !hasCalcboomStateParams(searchParams)) {
      router.replace(draftToPath(fromSession));
    }
  }, [searchParams, router]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    saveDraftToSession(draft);

    if (skipNextUrlWrite.current) {
      skipNextUrlWrite.current = false;
      return;
    }

    const paid = searchParams.get("paid");
    const extras = paid ? { paid } : undefined;
    const nextPath = draftToPath(draft, extras);
    const current =
      typeof window !== "undefined"
        ? `${window.location.pathname}${window.location.search}`
        : "";
    if (current !== nextPath) {
      router.replace(nextPath, { scroll: false });
    }
  }, [draft, router, searchParams]);

  useEffect(() => {
    let cancelled = false;
    async function loadUnlock() {
      try {
        const res = await fetch("/api/calcboom/unlock", { cache: "no-store" });
        const json = (await res.json()) as {
          unlocked?: boolean;
          authenticated?: boolean;
        };
        if (!cancelled) {
          setUnlocked(Boolean(json.unlocked));
          setAuthenticated(Boolean(json.authenticated));
        }
      } catch {
        if (!cancelled) {
          setUnlocked(false);
          setAuthenticated(false);
        }
      }
    }
    void loadUnlock();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const paid = searchParams.get("paid");
    if (paid !== "pending") return;

    toast.message("付款處理中", {
      description: "綠界確認後會自動解鎖，計算狀態已保留。",
    });

    let tries = 0;
    const poll = window.setInterval(() => {
      tries += 1;
      void fetch("/api/calcboom/unlock", { cache: "no-store" })
        .then((r) => r.json())
        .then((json: { unlocked?: boolean; authenticated?: boolean }) => {
          setUnlocked(Boolean(json.unlocked));
          setAuthenticated(Boolean(json.authenticated));
          if (json.unlocked) {
            toast.success("CalcBoom 已完整解鎖，進階分析已開啟");
            window.clearInterval(poll);
            router.replace(draftToPath(draft));
          }
        });
      if (tries >= 8) window.clearInterval(poll);
    }, 1500);

    return () => window.clearInterval(poll);
  }, [searchParams, router, draft]);

  const result = useMemo(() => {
    if (kind === "shopping") return calculateShopping(shopping);
    if (kind === "sidehustle") return calculateSidehustle(sidehustle);
    return calculateSubscription(subscription);
  }, [kind, shopping, sidehustle, subscription]);

  const sensitivity = useMemo(() => {
    if (!unlocked) return null;
    const input =
      kind === "shopping"
        ? shopping
        : kind === "sidehustle"
          ? sidehustle
          : subscription;
    return buildSensitivityReport(kind, input);
  }, [unlocked, kind, shopping, sidehustle, subscription]);

  const actions = useMemo(
    () => (unlocked ? buildActionChecklist(kind, result) : null),
    [unlocked, kind, result]
  );

  const visibleTips = unlocked ? result.tips : result.tips.slice(0, 1);
  const meta = RATING_META[result.rating];

  function applyScenario(nextKind: CalculatorKind) {
    startTransition(() => {
      setKind(nextKind);
      if (nextKind === "shopping") {
        setShopping(CALC_EXAMPLES.shopping.input as ShoppingInput);
      } else if (nextKind === "sidehustle") {
        setSidehustle(CALC_EXAMPLES.sidehustle.input as SidehustleInput);
      } else {
        setSubscription(CALC_EXAMPLES.subscription.input as SubscriptionInput);
      }
      setActivePill(nextKind);
      toast.success(`已套用：${CALC_EXAMPLES[nextKind].label}`);
      window.setTimeout(() => setActivePill(null), 1200);
      workbenchRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  }

  function requireUnlockOrAuth(action: "unlock" | "history") {
    saveDraftToSession(draft);
    if (!authenticated) {
      setUnlockOpen(true);
      return;
    }
    if (!unlocked) {
      setUnlockOpen(true);
      toast.message(
        action === "history" ? "儲存歷史需完整解鎖" : "解鎖完整避坑分析"
      );
    }
  }

  async function copyShareLink() {
    const url = calcboomShareUrl(draft);
    try {
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
      toast.success("已複製分享連結");
      window.setTimeout(() => setLinkCopied(false), 1800);
    } catch {
      toast.error("複製失敗", { description: url });
    }
  }

  async function startCheckout() {
    saveDraftToSession(draft);
    setPaying(true);
    try {
      const returnPath = draftToPath(draft, { paid: "pending" });
      const res = await fetch("/api/calcboom/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          app_code: "calcboom",
          return_path: returnPath,
        }),
      });

      if (res.status === 401) {
        window.location.assign(loginHref);
        return;
      }

      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("text/html")) {
        const html = await res.text();
        document.open();
        document.write(html);
        document.close();
        return;
      }

      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
      };
      toast.error(json.error || "無法建立付款訂單");
    } catch {
      toast.error("金流連線失敗，請稍後再試");
    } finally {
      setPaying(false);
    }
  }

  async function saveHistory() {
    if (!authenticated || !unlocked) {
      requireUnlockOrAuth("history");
      return;
    }
    setSaving(true);
    try {
      const inputs =
        kind === "shopping"
          ? shopping
          : kind === "sidehustle"
            ? sidehustle
            : subscription;
      const res = await fetch("/api/calcboom/records", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ calculator_type: kind, inputs }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        toast.error(json.error || "儲存失敗");
        return;
      }
      toast.success("已儲存到 NovaOS 雲端紀錄");
    } catch {
      toast.error("儲存失敗");
    } finally {
      setSaving(false);
    }
  }

  async function downloadCard() {
    if (!cardRef.current) return;
    setDownloading(true);
    try {
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(cardRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: "#070b16",
      });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `calcboom-${kind}-${Date.now()}.png`;
      a.click();
      setDownloaded(true);
      toast.success("圖卡已下載");
      window.setTimeout(() => setDownloaded(false), 2000);
    } catch {
      toast.error("圖卡匯出失敗，請改用截圖");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="calcboom-shell calcboom-atmosphere relative overflow-x-hidden">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[28rem] hero-grid-fade opacity-35 sm:h-[36rem]"
        aria-hidden
      />

      <div className="relative mx-auto max-w-6xl px-4 pb-28 pt-5 sm:pb-16 sm:pt-9">
        {/* Hero */}
        <section className="calcboom-fade-up grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-end lg:gap-8">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-400/10 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-cyan-200">
              <Sparkles className="h-3.5 w-3.5" />
              NOVAOS · CALCBOOM
            </p>
            <h1 className="mt-3 font-display text-[2.15rem] font-black leading-[1.08] tracking-tight text-white sm:mt-4 sm:text-5xl lg:text-[3.35rem]">
              {CALCBOOM_PRODUCT.name}
            </h1>
            <p className="mt-2 max-w-xl text-base font-semibold leading-snug text-cyan-50/95 sm:mt-3 sm:text-xl">
              一鍵算帳・避坑紅綠燈・生出脆分享卡
            </p>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-slate-400 sm:mt-3 sm:text-[15px]">
              把代購、副業、訂閱的真實數字算清楚，立刻長出 Threads 4:5
              圖卡——不是又一個陽春計算機。
            </p>

            <div className="mt-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                熱門情境快選
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {SCENARIO_PILLS.map((pill) => {
                  const selected = kind === pill.kind;
                  const flash = activePill === pill.kind;
                  return (
                    <button
                      key={pill.kind}
                      type="button"
                      title={pill.hint}
                      onClick={() => applyScenario(pill.kind)}
                      className={cn(
                        "rounded-full border px-3.5 py-2 text-sm font-semibold transition",
                        selected
                          ? "border-cyan-300/45 bg-cyan-400 text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.28)]"
                          : "border-white/10 bg-white/[0.04] text-slate-200 hover:border-cyan-300/30 hover:bg-white/[0.07]",
                        flash && "ring-2 ring-cyan-200/70"
                      )}
                    >
                      {pill.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="calcboom-fade-up-delay calcboom-panel relative hidden overflow-hidden rounded-[1.6rem] p-5 sm:block">
            <div className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-cyan-400/15 blur-3xl" />
            <div className="relative flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.14em] text-slate-500">
                  LIVE PREVIEW
                </p>
                <p className="mt-1 text-sm text-slate-300">
                  調整參數，結果與圖卡即時變臉
                </p>
              </div>
              <div
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-black",
                  result.rating === "good" &&
                    "bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-300/35",
                  result.rating === "caution" &&
                    "bg-amber-400/15 text-amber-200 ring-1 ring-amber-300/35",
                  result.rating === "trap" &&
                    "bg-rose-400/15 text-rose-300 ring-1 ring-rose-300/35"
                )}
              >
                <span aria-hidden>{meta.emoji}</span>
                {meta.label}
              </div>
            </div>
            <ResultMetrics result={result} className="mt-4" />
            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              {result.headline}
            </p>
          </div>
        </section>

        {/* Workbench */}
        <div
          ref={workbenchRef}
          id="workbench"
          className="calcboom-fade-up-delay-2 mt-6 scroll-mt-24 sm:mt-8"
        >
          <div className="sticky top-14 z-30 -mx-4 mb-4 border-b border-white/10 bg-[#05070f]/92 px-4 py-2.5 backdrop-blur-xl sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0 sm:py-0 sm:backdrop-blur-none">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
              <div className="flex rounded-2xl border border-white/10 bg-black/45 p-1 sm:bg-black/35">
                {TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setKind(tab.id)}
                    className={cn(
                      "flex-1 rounded-xl px-3 py-2.5 text-sm font-semibold transition",
                      kind === tab.id
                        ? "bg-cyan-400 text-slate-950 shadow"
                        : "text-slate-400 hover:text-white"
                    )}
                  >
                    <span className="sm:hidden">{tab.short}</span>
                    <span className="hidden sm:inline">{tab.label}</span>
                  </button>
                ))}
              </div>
              <p className="hidden text-xs text-slate-500 sm:block">
                免費評級＋1 避坑　｜　NT${CALCBOOM_UNLOCK_PRICE}{" "}
                解鎖敏感度與完整建議
              </p>
            </div>
          </div>

          <div className="grid items-start gap-5 lg:grid-cols-[1.05fr_0.95fr]">
            {/* Left: inputs */}
            <section className="calcboom-panel rounded-[1.6rem] p-5 sm:p-6">
              <div className="mb-5 flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-400/15 text-cyan-300">
                  <Calculator className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">即時算帳工作台</h2>
                  <p className="text-xs text-slate-500">
                    滑桿與數字雙向同步・拖一下就重算
                  </p>
                </div>
              </div>

              <div className="space-y-5">
                {kind === "shopping" ? (
                  <>
                    <NumberField
                      label="商品原價"
                      value={shopping.price}
                      onChange={(price) => setShopping((s) => ({ ...s, price }))}
                      max={200000}
                      step={100}
                      suffix="元"
                    />
                    <NumberField
                      label="手續費"
                      value={shopping.feePercent}
                      onChange={(feePercent) =>
                        setShopping((s) => ({ ...s, feePercent }))
                      }
                      max={40}
                      step={0.5}
                      suffix="%"
                    />
                    <NumberField
                      label="運費／關稅"
                      value={shopping.shipping}
                      onChange={(shipping) =>
                        setShopping((s) => ({ ...s, shipping }))
                      }
                      max={20000}
                      step={50}
                      suffix="元"
                    />
                    <NumberField
                      label="贈品價值"
                      value={shopping.giftValue}
                      onChange={(giftValue) =>
                        setShopping((s) => ({ ...s, giftValue }))
                      }
                      max={20000}
                      step={50}
                      suffix="元"
                      hint="請用你實際會用到的二手價估算"
                    />
                    <NumberField
                      label="預估使用壽命"
                      value={shopping.lifespanMonths}
                      onChange={(lifespanMonths) =>
                        setShopping((s) => ({ ...s, lifespanMonths }))
                      }
                      min={1}
                      max={84}
                      step={1}
                      suffix="月"
                    />
                  </>
                ) : null}

                {kind === "sidehustle" ? (
                  <>
                    <NumberField
                      label="啟動成本"
                      value={sidehustle.startupCost}
                      onChange={(startupCost) =>
                        setSidehustle((s) => ({ ...s, startupCost }))
                      }
                      max={200000}
                      step={500}
                      suffix="元"
                    />
                    <NumberField
                      label="單筆營業額"
                      value={sidehustle.revenuePerDeal}
                      onChange={(revenuePerDeal) =>
                        setSidehustle((s) => ({ ...s, revenuePerDeal }))
                      }
                      max={50000}
                      step={10}
                      suffix="元"
                    />
                    <NumberField
                      label="料工成本"
                      value={sidehustle.materialCost}
                      onChange={(materialCost) =>
                        setSidehustle((s) => ({ ...s, materialCost }))
                      }
                      max={50000}
                      step={10}
                      suffix="元"
                    />
                    <NumberField
                      label="每月固定支出"
                      value={sidehustle.monthlyFixed}
                      onChange={(monthlyFixed) =>
                        setSidehustle((s) => ({ ...s, monthlyFixed }))
                      }
                      max={100000}
                      step={100}
                      suffix="元"
                    />
                    <NumberField
                      label="每週耗時（含備料溝通）"
                      value={sidehustle.weeklyHours}
                      onChange={(weeklyHours) =>
                        setSidehustle((s) => ({ ...s, weeklyHours }))
                      }
                      max={80}
                      step={0.5}
                      suffix="小時"
                    />
                  </>
                ) : null}

                {kind === "subscription" ? (
                  <>
                    <NumberField
                      label="月費"
                      value={subscription.monthlyFee}
                      onChange={(monthlyFee) =>
                        setSubscription((s) => ({ ...s, monthlyFee }))
                      }
                      max={5000}
                      step={10}
                      suffix="元"
                    />
                    <NumberField
                      label="年費（若有則優先）"
                      value={subscription.yearlyFee}
                      onChange={(yearlyFee) =>
                        setSubscription((s) => ({ ...s, yearlyFee }))
                      }
                      max={30000}
                      step={100}
                      suffix="元"
                    />
                    <NumberField
                      label="每週使用次數"
                      value={subscription.weeklyUses}
                      onChange={(weeklyUses) =>
                        setSubscription((s) => ({ ...s, weeklyUses }))
                      }
                      max={40}
                      step={0.5}
                      suffix="次"
                    />
                    <NumberField
                      label="綁約違約金"
                      value={subscription.earlyTerminateFee}
                      onChange={(earlyTerminateFee) =>
                        setSubscription((s) => ({ ...s, earlyTerminateFee }))
                      }
                      max={10000}
                      step={50}
                      suffix="元"
                    />
                    <NumberField
                      label="單次替代消費"
                      value={subscription.alternativePerUse}
                      onChange={(alternativePerUse) =>
                        setSubscription((s) => ({ ...s, alternativePerUse }))
                      }
                      max={2000}
                      step={5}
                      suffix="元"
                      hint="不用會員、單次購買的價格"
                    />
                  </>
                ) : null}
              </div>
            </section>

            {/* Right: live card + actions */}
            <section className="space-y-4 lg:sticky lg:top-[4.5rem]">
              <div className="calcboom-panel rounded-[1.6rem] p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-white">
                      4:5 脆分享卡預覽
                    </h3>
                    <p className="text-xs text-slate-500">
                      {unlocked ? "完整版圖卡" : "基礎分享卡"}・即時同步
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={copyShareLink}
                      className={cn(
                        "border-white/15 bg-white/5 text-slate-100 hover:bg-white/10",
                        linkCopied && "border-emerald-300/40 text-emerald-200"
                      )}
                    >
                      {linkCopied ? (
                        <Check className="mr-1.5 h-4 w-4" />
                      ) : (
                        <Link2 className="mr-1.5 h-4 w-4" />
                      )}
                      {linkCopied ? "已複製連結" : "複製連結"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={downloading}
                      onClick={downloadCard}
                      className={cn(
                        "bg-white text-slate-900 hover:bg-slate-100",
                        downloaded && "bg-emerald-300 hover:bg-emerald-300"
                      )}
                    >
                      {downloading ? (
                        <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                      ) : downloaded ? (
                        <Check className="mr-1.5 h-4 w-4" />
                      ) : (
                        <Download className="mr-1.5 h-4 w-4" />
                      )}
                      {downloading
                        ? "匯出中…"
                        : downloaded
                          ? "圖卡已下載"
                          : "下載 PNG"}
                    </Button>
                  </div>
                </div>

                <div className="mx-auto mt-4 max-w-[320px]">
                  <ShareCard
                    ref={cardRef}
                    kind={kind}
                    result={result}
                    unlocked={unlocked}
                    className="shadow-[0_24px_80px_rgba(0,0,0,0.45)] ring-1 ring-white/10"
                  />
                </div>

                <div className="mt-4">
                  <ThreadsCopyBlock
                    kind={kind}
                    result={result}
                    unlocked={unlocked}
                    shareUrl={calcboomShareUrl(draft)}
                  />
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* Detailed results below fold */}
        <section className="mt-6 grid gap-5 lg:grid-cols-2">
          <div className="calcboom-panel rounded-[1.6rem] p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.14em] text-slate-500">
                  即時評級{unlocked ? "・完整版" : "・免費核心"}
                </p>
                <div
                  className={cn(
                    "mt-2 inline-flex items-center gap-2 rounded-2xl px-3.5 py-2 text-xl font-black",
                    result.rating === "good" &&
                      "bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-300/30",
                    result.rating === "caution" &&
                      "bg-amber-400/15 text-amber-200 ring-1 ring-amber-300/30",
                    result.rating === "trap" &&
                      "bg-rose-400/15 text-rose-300 ring-1 ring-rose-300/30"
                  )}
                >
                  <span>{meta.emoji}</span>
                  <span>{meta.label}</span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  {result.headline}
                </p>
              </div>
            </div>

            <ResultMetrics result={result} className="mt-4" />

            <div className="mt-5 space-y-2">
              {visibleTips.map((tip, index) => (
                <div
                  key={`${index}-${tip.slice(0, 12)}`}
                  className="rounded-2xl border border-white/10 bg-black/30 px-3.5 py-3 text-sm text-slate-200"
                >
                  <span className="mr-2 text-xs font-bold text-cyan-300">
                    避坑 {index + 1}
                  </span>
                  {tip}
                </div>
              ))}

              {!unlocked ? (
                <button
                  type="button"
                  onClick={() => {
                    saveDraftToSession(draft);
                    setUnlockOpen(true);
                  }}
                  className="flex w-full items-center justify-between rounded-2xl border border-dashed border-cyan-300/30 bg-cyan-400/5 px-4 py-3 text-left transition hover:bg-cyan-400/10"
                >
                  <span className="text-sm text-cyan-100">
                    還有 2 條避坑＋敏感度分析＋行動清單未解鎖
                  </span>
                  <span className="text-xs font-bold text-cyan-300">
                    NT${CALCBOOM_UNLOCK_PRICE}
                  </span>
                </button>
              ) : null}
            </div>

            {actions ? (
              <div className="mt-4 rounded-2xl border border-white/10 bg-black/25 p-3.5">
                <p className="flex items-center gap-2 text-sm font-semibold text-white">
                  <CheckSquare className="h-4 w-4 text-cyan-300" />
                  行動清單
                </p>
                <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-slate-300">
                  {actions.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ol>
              </div>
            ) : null}

            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                type="button"
                onClick={() => {
                  saveDraftToSession(draft);
                  setUnlockOpen(true);
                }}
                className="bg-cyan-400 text-slate-950 hover:bg-cyan-300"
              >
                NT${CALCBOOM_UNLOCK_PRICE} 完整解鎖
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={saveHistory}
                className="border-white/15 bg-white/5 text-slate-100 hover:bg-white/10"
              >
                {saving ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <History className="mr-2 h-4 w-4" />
                )}
                儲存歷史
              </Button>
            </div>

            <CalcBoomDisclaimer className="mt-4" />
          </div>

          <div className="space-y-4">
            {sensitivity ? <SensitivityPanel report={sensitivity} /> : null}
            {!sensitivity ? (
              <div className="calcboom-panel rounded-[1.6rem] p-5 text-sm text-slate-400">
                解鎖後這裡會展開「變數敏感度分析」——輸入上下浮動時的損益臨界一目了然。
              </div>
            ) : null}
            <CalcBoomDisclaimer compact className="opacity-80" />
          </div>
        </section>
      </div>

      {/* Mobile sticky actions */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#070b16]/95 px-4 pb-[max(0.65rem,env(safe-area-inset-bottom))] pt-2.5 backdrop-blur-xl sm:hidden">
        <div className="mx-auto flex max-w-6xl gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-11 flex-1 border-white/15 bg-white/5 text-slate-100 hover:bg-white/10"
            disabled={downloading}
            onClick={downloadCard}
          >
            {downloading ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-1.5 h-4 w-4" />
            )}
            下載圖卡
          </Button>
          <Button
            type="button"
            className="h-11 flex-[1.35] bg-cyan-400 text-slate-950 hover:bg-cyan-300"
            onClick={() => {
              saveDraftToSession(draft);
              setUnlockOpen(true);
            }}
          >
            {unlocked ? "已解鎖" : `NT$${CALCBOOM_UNLOCK_PRICE} 解鎖`}
          </Button>
        </div>
      </div>

      <UnlockModal
        open={unlockOpen}
        onClose={() => setUnlockOpen(false)}
        authenticated={authenticated}
        loading={paying}
        loginHref={loginHref}
        onLogin={() => {
          saveDraftToSession(draft);
          window.location.assign(loginHref);
        }}
        onPay={startCheckout}
      />
    </div>
  );
}
