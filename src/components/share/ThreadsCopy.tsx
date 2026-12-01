"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import type { AnyCalcResult, CalculatorKind } from "@/lib/calculators";
import { buildThreadsCopy } from "@/lib/calcboom/copy";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ThreadsCopyBlock({
  kind,
  result,
  unlocked,
  shareUrl,
}: {
  kind: CalculatorKind;
  result: AnyCalcResult;
  unlocked: boolean;
  shareUrl?: string;
}) {
  const [copied, setCopied] = useState(false);
  const base = buildThreadsCopy(kind, result, { unlocked });
  const text = shareUrl
    ? `${base.replace(
        "paycheck.com.de/calcboom",
        shareUrl.replace(/^https?:\/\//, "")
      )}`
    : base;

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("已複製脆風文案");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("複製失敗，請手動選取文字");
    }
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-black/35 p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-white">一鍵複製脆風文案</p>
          <p className="mt-0.5 text-xs text-slate-400">
            精準數字 × 情緒鉤子，貼上 Threads 就能發
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          onClick={onCopy}
          className={cn(
            "bg-cyan-400 text-slate-950 hover:bg-cyan-300",
            copied && "bg-emerald-300 hover:bg-emerald-300"
          )}
        >
          {copied ? (
            <Check className="mr-1.5 h-4 w-4" />
          ) : (
            <Copy className="mr-1.5 h-4 w-4" />
          )}
          {copied ? "已複製文案" : "複製"}
        </Button>
      </div>
      <pre className="mt-3 max-h-44 overflow-auto whitespace-pre-wrap rounded-xl border border-white/5 bg-[#070b14] p-3 text-xs leading-relaxed text-slate-300">
        {text}
      </pre>
    </div>
  );
}
