"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toPng } from "html-to-image";
import {
  Calculator,
  Download,
  Flame,
  History,
  Sparkles,
  Wand2,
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
import {
  CALCBOOM_BASE_PATH,
  CALCBOOM_PRODUCT,
  CALCBOOM_UNLOCK_PRICE,
} from "@/lib/calcboom/constants";
import { NumberField } from "@/components/calculators/NumberField";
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

export function CalcBoomApp() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const cardRef = useRef<HTMLDivElement>(null);
  const [kind, setKind] = useState<CalculatorKind>("shopping");
  const [shopping, setShopping] = useState<ShoppingInput>(
    CALC_EXAMPLES.shopping.input as ShoppingInput
  );
  const [sidehustle, setSidehustle] = useState<SidehustleInput>(
    CALC_EXAMPLES.sidehustle.input as SidehustleInput
  );
  const [subscription, setSubscription] = useState<SubscriptionInput>(
    CALC_EXAMPLES.subscription.input as SubscriptionInput
  );
  const [authenticated, setAuthenticated] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [, startTransition] = useTransition();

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
    if (paid === "pending") {
      toast.message("付款處理中", {
        description: "綠界確認後會自動解鎖，稍候重新整理即可。",
      });
      const t = window.setTimeout(() => {
        void fetch("/api/calcboom/unlock", { cache: "no-store" })
          .then((r) => r.json())
          .then((json: { unlocked?: boolean; authenticated?: boolean }) => {
            setUnlocked(Boolean(json.unlocked));
            setAuthenticated(Boolean(json.authenticated));
            if (json.unlocked) {
              toast.success("CalcBoom 已完整解鎖");
              router.replace(CALCBOOM_BASE_PATH);
            }
          });
      }, 1200);
      return () => window.clearTimeout(t);
    }
  }, [searchParams, router]);

  const result = useMemo(() => {
    if (kind === "shopping") return calculateShopping(shopping);
    if (kind === "sidehustle") return calculateSidehustle(sidehustle);
    return calculateSubscription(subscription);
  }, [kind, shopping, sidehustle, subscription]);

  const visibleTips = unlocked ? result.tips : result.tips.slice(0, 1);
  const meta = RATING_META[result.rating];
  const example = CALC_EXAMPLES[kind];

  function fillExample() {
    startTransition(() => {
      if (kind === "shopping") {
        setShopping(CALC_EXAMPLES.shopping.input as ShoppingInput);
      } else if (kind === "sidehustle") {
        setSidehustle(CALC_EXAMPLES.sidehustle.input as SidehustleInput);
      } else {
        setSubscription(CALC_EXAMPLES.subscription.input as SubscriptionInput);
      }
      toast.success(`已填入：${example.label}`);
    });
  }

  function requireUnlockOrAuth(action: "unlock" | "history") {
    if (!authenticated) {
      setUnlockOpen(true);
      return;
    }
    if (!unlocked) {
      setUnlockOpen(true);
      toast.message(
        action === "history" ? "儲存歷史需完整解鎖" : "解鎖完整避坑分析"
      );
      return;
    }
  }

  async function startCheckout() {
    setPaying(true);
    try {
      const res = await fetch("/api/calcboom/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ app_code: "calcboom" }),
      });

      if (res.status === 401) {
        window.location.assign(
          `/login?next=${encodeURIComponent(CALCBOOM_BASE_PATH)}`
        );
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
        code?: string;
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
      const dataUrl = await toPng(cardRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: "#070b16",
      });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `calcboom-${kind}-${Date.now()}.png`;
      a.click();
      toast.success("圖卡已下載");
    } catch {
      toast.error("圖卡匯出失敗，請改用截圖");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 top-10 h-64 w-64 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="absolute right-0 top-40 h-72 w-72 rounded-full bg-amber-400/10 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-8 sm:pt-10">
        <section className="max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-200">
            <Flame className="h-3.5 w-3.5" />
            NovaOS 社交算帳模組
          </p>
          <h1 className="mt-4 text-4xl font-black tracking-tight text-white sm:text-5xl">
            {CALCBOOM_PRODUCT.name}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-300 sm:text-lg">
            {CALCBOOM_PRODUCT.tagline}
          </p>
        </section>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex rounded-2xl border border-white/10 bg-black/30 p-1">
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
          <Button
            type="button"
            variant="outline"
            onClick={fillExample}
            className="border-white/15 bg-white/5 text-slate-100 hover:bg-white/10 hover:text-white"
          >
            <Wand2 className="mr-2 h-4 w-4" />
            一鍵填入爆款範例
          </Button>
        </div>

        <p className="mt-2 text-xs text-slate-500">
          範例：{example.label} — {example.blurb}
        </p>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="rounded-3xl border border-white/10 bg-[#0b1220]/90 p-5 shadow-xl shadow-black/20">
            <div className="mb-4 flex items-center gap-2 text-white">
              <Calculator className="h-5 w-5 text-cyan-300" />
              <h2 className="text-lg font-bold">輸入條件</h2>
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

          <section className="space-y-4">
            <div className="rounded-3xl border border-white/10 bg-[#0b1220]/90 p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold tracking-wider text-slate-400">
                    即時評級
                  </p>
                  <div
                    className={cn(
                      "mt-2 inline-flex items-center gap-2 rounded-2xl px-3 py-2 text-xl font-black",
                      result.rating === "good" && "bg-emerald-400/15 text-emerald-300",
                      result.rating === "caution" && "bg-amber-400/15 text-amber-200",
                      result.rating === "trap" && "bg-rose-400/15 text-rose-300"
                    )}
                  >
                    <span>{meta.emoji}</span>
                    <span>{meta.label}</span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-300">
                    {result.headline}
                  </p>
                </div>
                <Sparkles className="h-5 w-5 text-cyan-300" />
              </div>

              <div className="mt-5 space-y-2">
                {visibleTips.map((tip, index) => (
                  <div
                    key={`${index}-${tip.slice(0, 12)}`}
                    className="rounded-2xl border border-white/10 bg-black/25 px-3 py-3 text-sm text-slate-200"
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
                    onClick={() => setUnlockOpen(true)}
                    className="flex w-full items-center justify-between rounded-2xl border border-dashed border-cyan-300/30 bg-cyan-400/5 px-4 py-3 text-left transition hover:bg-cyan-400/10"
                  >
                    <span className="text-sm text-cyan-100">
                      還有 2 條進階避坑點未解鎖
                    </span>
                    <span className="text-xs font-bold text-cyan-300">
                      NT${CALCBOOM_UNLOCK_PRICE}
                    </span>
                  </button>
                ) : null}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  type="button"
                  onClick={() => setUnlockOpen(true)}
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
                  <History className="mr-2 h-4 w-4" />
                  儲存歷史
                </Button>
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-[#0b1220]/90 p-5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="text-base font-bold text-white">Threads 爆款圖卡</h3>
                <Button
                  type="button"
                  size="sm"
                  disabled={downloading}
                  onClick={downloadCard}
                  className="bg-white text-slate-900 hover:bg-slate-100"
                >
                  <Download className="mr-1.5 h-4 w-4" />
                  下載 PNG
                </Button>
              </div>
              <div className="mx-auto max-w-sm">
                <ShareCard ref={cardRef} kind={kind} result={result} />
              </div>
              <div className="mt-4">
                <ThreadsCopyBlock
                  kind={kind}
                  result={result}
                  unlocked={unlocked}
                />
              </div>
            </div>
          </section>
        </div>
      </div>

      <UnlockModal
        open={unlockOpen}
        onClose={() => setUnlockOpen(false)}
        authenticated={authenticated}
        loading={paying}
        onLogin={() => {
          window.location.assign(
            `/login?next=${encodeURIComponent(CALCBOOM_BASE_PATH)}`
          );
        }}
        onPay={startCheckout}
      />
    </div>
  );
}
