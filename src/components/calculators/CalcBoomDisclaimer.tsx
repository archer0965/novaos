import Link from "next/link";
import {
  CALCBOOM_PRIVACY_PATH,
  CALCBOOM_SHORT_DISCLAIMER,
  CALCBOOM_TERMS_PATH,
} from "@/lib/calcboom/legal";
import { cn } from "@/lib/utils";

export function CalcBoomDisclaimer({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <aside
      className={cn(
        "rounded-2xl border border-white/10 bg-black/25 px-3 py-3 text-[11px] leading-relaxed text-slate-400",
        className
      )}
      role="note"
    >
      <p>
        <span className="font-semibold text-slate-300">免責提示：</span>
        {CALCBOOM_SHORT_DISCLAIMER}
      </p>
      {!compact ? (
        <p className="mt-2">
          詳見{" "}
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
          。
        </p>
      ) : null}
    </aside>
  );
}
