"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  REBIRTH_GAME_LEGAL_LINKS,
  REBIRTH_GAME_RULES_SECTIONS,
  type RulesSectionId,
  setLocalTermsAck,
} from "@/lib/rebirth-game";

export function RulesTermsModal({
  open,
  onClose,
  requireAck = false,
  onAck,
}: {
  open: boolean;
  onClose: () => void;
  /** 首次進場或結帳前：必須勾選確認 */
  requireAck?: boolean;
  onAck?: () => void;
}) {
  const [tab, setTab] = useState<RulesSectionId>("rules");
  const [checked, setChecked] = useState(false);
  if (!open) return null;

  const section =
    REBIRTH_GAME_RULES_SECTIONS.find((s) => s.id === tab) ||
    REBIRTH_GAME_RULES_SECTIONS[0]!;

  return (
    <div className="rebirth-modal-backdrop fixed inset-0 z-[60] flex items-end justify-center sm:items-center">
      <button
        type="button"
        aria-label="關閉條款"
        className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm max-md:backdrop-blur-none max-md:bg-slate-950/85"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rebirth-rules-title"
        className="rebirth-modal-sheet relative z-10 w-full max-w-lg rounded-t-3xl border border-white/10 bg-[#0b1224] p-4 shadow-2xl sm:rounded-3xl sm:p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-amber-200/80">拓新雲端 NovaOS</p>
            <h2
              id="rebirth-rules-title"
              className="font-display text-xl text-white"
            >
              遊戲規則與付費須知
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rebirth-touch rounded-lg p-2 text-white/70 hover:bg-white/10 hover:text-white"
            aria-label="關閉"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rebirth-tab-strip mt-4 rounded-xl bg-white/5 p-1">
          {REBIRTH_GAME_RULES_SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setTab(s.id)}
              className={
                tab === s.id
                  ? "rebirth-touch rounded-lg bg-amber-400 px-3 py-1.5 text-sm font-medium text-slate-950"
                  : "rebirth-touch rounded-lg px-3 py-1.5 text-sm text-white/70 hover:bg-white/10 hover:text-white"
              }
            >
              {s.title}
            </button>
          ))}
        </div>

        <div className="mt-4 space-y-3 text-sm leading-relaxed text-white/75">
          {section.paragraphs.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
        </div>

        <ul className="mt-4 space-y-1 border-t border-white/10 pt-3 text-sm">
          {REBIRTH_GAME_LEGAL_LINKS.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                target="_blank"
                rel="noreferrer"
                className="text-sky-300 underline-offset-2 hover:underline"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        {requireAck ? (
          <div className="mt-4 space-y-3 rounded-2xl border border-amber-400/25 bg-amber-400/10 p-3">
            <label className="flex cursor-pointer items-start gap-2 text-sm text-amber-50">
              <input
                type="checkbox"
                className="mt-1 accent-amber-400"
                checked={checked}
                onChange={(e) => setChecked(e.target.checked)}
              />
              <span>
                我已閱讀並同意遊戲規則、服務條款與付費／退款須知（數位商品原則上不退款）。
              </span>
            </label>
            <Button
              className="rebirth-touch w-full gap-2 bg-amber-400 text-slate-950 hover:bg-amber-300"
              disabled={!checked}
              onClick={() => {
                const iso = new Date().toISOString();
                setLocalTermsAck(iso);
                onAck?.();
                onClose();
              }}
            >
              <Check className="h-4 w-4" />
              確認並繼續
            </Button>
          </div>
        ) : (
          <Button
            variant="secondary"
            className="rebirth-touch mt-4 w-full"
            onClick={onClose}
          >
            關閉
          </Button>
        )}
      </div>
    </div>
  );
}
