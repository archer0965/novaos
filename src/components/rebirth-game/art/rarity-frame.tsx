"use client";

import type { ReactNode } from "react";
import type { GachaRarity } from "@/lib/rebirth-game";
import { cn } from "@/lib/utils";

const RARITY_STYLE: Record<
  GachaRarity,
  { frame: string; glow: string; label: string; chip: string }
> = {
  R: {
    frame: "from-slate-400 via-slate-300 to-slate-500",
    glow: "shadow-[0_0_16px_rgba(148,163,184,0.35)]",
    label: "R",
    chip: "bg-slate-400 text-slate-950",
  },
  SR: {
    frame: "from-sky-400 via-cyan-300 to-blue-500",
    glow: "shadow-[0_0_22px_rgba(56,189,248,0.45)]",
    label: "SR",
    chip: "bg-sky-400 text-slate-950",
  },
  SSR: {
    frame: "from-violet-400 via-fuchsia-300 to-purple-600",
    glow: "shadow-[0_0_28px_rgba(167,139,250,0.55)]",
    label: "SSR",
    chip: "bg-violet-400 text-slate-950",
  },
  UR: {
    frame: "from-amber-300 via-yellow-200 to-orange-500",
    glow: "shadow-[0_0_36px_rgba(245,158,11,0.65)]",
    label: "UR",
    chip: "bg-amber-400 text-slate-950",
  },
};

export function RarityFrame({
  rarity,
  children,
  className,
  showLabel = true,
}: {
  rarity: GachaRarity;
  children: ReactNode;
  className?: string;
  showLabel?: boolean;
}) {
  const style = RARITY_STYLE[rarity];
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl p-[2px]",
        style.glow,
        className
      )}
    >
      <div
        className={cn(
          "absolute inset-0 bg-gradient-to-br opacity-95",
          style.frame
        )}
      />
      <div className="relative overflow-hidden rounded-[0.9rem] bg-[#0a0f1c]">
        {showLabel ? (
          <span
            className={cn(
              "absolute left-2 top-2 z-10 rounded-md px-1.5 py-0.5 text-[10px] font-black tracking-wide",
              style.chip
            )}
          >
            {style.label}
          </span>
        ) : null}
        {children}
      </div>
    </div>
  );
}

export function trackAsRarity(level: number): GachaRarity {
  if (level >= 40) return "UR";
  if (level >= 20) return "SSR";
  if (level >= 8) return "SR";
  return "R";
}
