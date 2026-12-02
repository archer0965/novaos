"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Loader2, Lock, X } from "lucide-react";
import { CALCBOOM_UNLOCK_PRICE } from "@/lib/calcboom/constants";
import {
  CALCBOOM_PRIVACY_PATH,
  CALCBOOM_TERMS_PATH,
} from "@/lib/calcboom/legal";
import { Button } from "@/components/ui/button";

export function UnlockModal({
  open,
  onClose,
  authenticated,
  loading,
  loginHref,
  onLogin,
  onPay,
}: {
  open: boolean;
  onClose: () => void;
  authenticated: boolean;
  loading: boolean;
  loginHref: string;
  onLogin: () => void;
  onPay: () => void;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/65 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="calcboom-unlock-title"
    >
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        aria-label="關閉"
        onClick={onClose}
      />
      <div className="relative w-full max-w-md rounded-3xl border border-white/10 bg-[#0c1424] p-5 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"
          aria-label="關閉視窗"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-400/15 text-cyan-300">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <p
              id="calcboom-unlock-title"
              className="text-lg font-bold text-white"
            >
              完整解鎖避坑分析
            </p>
            <p className="text-sm text-slate-400">
              NovaOS 統一登入／綠界付款（計算狀態會自動帶回）
            </p>
          </div>
        </div>

        <ul className="mt-4 space-y-2 text-sm text-slate-300">
          <li>・解鎖全部 3 條避坑提醒＋行動清單</li>
          <li>・變數敏感度：上下浮動時的損益臨界點</li>
          <li>・儲存算帳歷史到雲端</li>
          <li>・一次買斷 NT${CALCBOOM_UNLOCK_PRICE}，終身使用</li>
        </ul>

        <div className="mt-5 grid gap-2">
          {!authenticated ? (
            <Button
              type="button"
              onClick={onLogin}
              className="h-11 bg-cyan-400 text-slate-950 hover:bg-cyan-300"
            >
              使用 NovaOS 帳號登入
            </Button>
          ) : (
            <Button
              type="button"
              disabled={loading}
              onClick={onPay}
              className="h-11 bg-cyan-400 text-slate-950 hover:bg-cyan-300"
            >
              {loading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              NT${CALCBOOM_UNLOCK_PRICE} 完整解鎖
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            className="text-slate-300 hover:bg-white/5 hover:text-white"
            onClick={onClose}
          >
            先繼續免費試算
          </Button>
        </div>

        <p className="mt-3 text-center text-[11px] leading-relaxed text-slate-500">
          付款走 NovaOS 主站綠界通道。繼續即表示您知悉試算僅供參考，並可詳閱{" "}
          <Link
            href={CALCBOOM_TERMS_PATH}
            className="text-cyan-300/90 underline-offset-2 hover:underline"
          >
            使用條款
          </Link>
          {" · "}
          <Link
            href={CALCBOOM_PRIVACY_PATH}
            className="text-cyan-300/90 underline-offset-2 hover:underline"
          >
            隱私權聲明
          </Link>
          {" · "}
          <Link href="/refund" className="underline-offset-2 hover:underline">
            付費／退款
          </Link>
          。
          <br />
          <a href={loginHref} className="underline-offset-2 hover:underline">
            登入頁（保留計算）
          </a>
        </p>
      </div>
    </div>,
    document.body
  );
}
