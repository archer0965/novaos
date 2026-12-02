"use client";

import { useId } from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export function NumberField({
  label,
  value,
  onChange,
  min = 0,
  max = 100000,
  step = 1,
  suffix,
  hint,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
  hint?: string;
}) {
  const id = useId();
  const clampedMax = Math.max(min, max);
  const safe = Math.min(clampedMax, Math.max(min, Number.isFinite(value) ? value : 0));
  const pct =
    clampedMax === min ? 0 : ((safe - min) / (clampedMax - min)) * 100;

  return (
    <div className="group space-y-2.5">
      <div className="flex items-end justify-between gap-3">
        <Label
          htmlFor={id}
          className="text-[13px] font-medium text-slate-300 transition group-focus-within:text-cyan-100"
        >
          {label}
        </Label>
        <div className="flex items-center gap-1.5">
          <input
            id={id}
            type="number"
            inputMode="decimal"
            className={cn(
              "h-10 w-[7.25rem] rounded-xl border border-white/10 bg-[#060a14]/90 px-3",
              "text-right font-display text-sm font-semibold tabular-nums text-white",
              "outline-none transition",
              "hover:border-cyan-300/25",
              "focus:border-cyan-300/50 focus:ring-2 focus:ring-cyan-400/25"
            )}
            value={Number.isFinite(value) ? value : 0}
            min={min}
            max={clampedMax}
            step={step}
            onChange={(e) => {
              const next = Number(e.target.value);
              onChange(Number.isFinite(next) ? next : 0);
            }}
          />
          {suffix ? (
            <span className="min-w-[1.75rem] text-xs text-slate-500">
              {suffix}
            </span>
          ) : null}
        </div>
      </div>

      <div className="relative h-7">
        <div className="pointer-events-none absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-cyan-500/80 to-sky-300"
            style={{ width: `${pct}%` }}
          />
        </div>
        <input
          type="range"
          aria-label={label}
          className="calcboom-range absolute inset-0 w-full cursor-pointer appearance-none bg-transparent"
          min={min}
          max={clampedMax}
          step={step}
          value={safe}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      </div>
      {hint ? (
        <p className="text-[11px] leading-snug text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}
