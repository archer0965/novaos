"use client";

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
  const clampedMax = Math.max(min, max);

  return (
    <div className="space-y-2">
      <div className="flex items-end justify-between gap-3">
        <Label className="text-sm text-slate-200">{label}</Label>
        <div className="flex items-center gap-1.5">
          <input
            type="number"
            inputMode="decimal"
            className={cn(
              "h-9 w-28 rounded-xl border border-white/10 bg-black/40 px-3 text-right text-sm",
              "tabular-nums text-white outline-none ring-cyan-400/40 focus:ring-2"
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
            <span className="text-xs text-slate-400">{suffix}</span>
          ) : null}
        </div>
      </div>
      <input
        type="range"
        className="w-full accent-cyan-400"
        min={min}
        max={clampedMax}
        step={step}
        value={Math.min(clampedMax, Math.max(min, value))}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {hint ? <p className="text-[11px] text-slate-500">{hint}</p> : null}
    </div>
  );
}
