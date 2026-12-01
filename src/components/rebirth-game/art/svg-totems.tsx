"use client";

import type { TrackId } from "@/lib/rebirth-game";

/** 神豪：黑卡＋金幣光暈 */
export function WealthTotemSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 280" className={className} aria-hidden>
      <defs>
        <linearGradient id="w-card" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1c1917" />
          <stop offset="50%" stopColor="#292524" />
          <stop offset="100%" stopColor="#0c0a09" />
        </linearGradient>
        <linearGradient id="w-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <radialGradient id="w-glow" cx="50%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="250" rx="62" ry="12" fill="#000" opacity="0.35" />
      <circle cx="100" cy="120" r="88" fill="url(#w-glow)" />
      <rect
        x="48"
        y="48"
        width="104"
        height="164"
        rx="14"
        fill="url(#w-card)"
        stroke="url(#w-gold)"
        strokeWidth="3"
      />
      <rect
        x="58"
        y="60"
        width="84"
        height="52"
        rx="6"
        fill="#0c0a09"
        stroke="#f59e0b"
        strokeWidth="1.5"
        opacity="0.9"
      />
      <text
        x="100"
        y="92"
        textAnchor="middle"
        fill="#fde68a"
        fontSize="22"
        fontWeight="700"
        fontFamily="Georgia, serif"
      >
        BLACK
      </text>
      <circle cx="100" cy="150" r="22" fill="url(#w-gold)" />
      <circle
        cx="100"
        cy="150"
        r="16"
        fill="none"
        stroke="#78350f"
        strokeWidth="2"
      />
      <path
        d="M100 138 v24 M92 146 h16 M92 154 h16"
        stroke="#78350f"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M70 200 Q100 230 130 200"
        fill="none"
        stroke="#f59e0b"
        strokeWidth="2"
        opacity="0.7"
      />
      <circle cx="78" cy="188" r="4" fill="#fde68a" />
      <circle cx="122" cy="188" r="4" fill="#fde68a" />
    </svg>
  );
}

/** 御鬼：符紙＋鬼影角 */
export function GhostTotemSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 280" className={className} aria-hidden>
      <defs>
        <linearGradient id="g-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#a78bfa" />
          <stop offset="55%" stopColor="#6d28d9" />
          <stop offset="100%" stopColor="#1e1b4b" />
        </linearGradient>
        <radialGradient id="g-glow" cx="50%" cy="35%" r="50%">
          <stop offset="0%" stopColor="#c4b5fd" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#7c3aed" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="250" rx="58" ry="11" fill="#000" opacity="0.35" />
      <circle cx="100" cy="110" r="90" fill="url(#g-glow)" />
      <path
        d="M100 40 C70 55 55 90 58 130 C62 175 78 210 100 235 C122 210 138 175 142 130 C145 90 130 55 100 40 Z"
        fill="url(#g-body)"
        stroke="#ddd6fe"
        strokeWidth="2"
      />
      <path
        d="M78 58 L70 28 L88 48 Z M122 58 L130 28 L112 48 Z"
        fill="#4c1d95"
        stroke="#c4b5fd"
        strokeWidth="1.5"
      />
      <ellipse cx="82" cy="118" rx="10" ry="14" fill="#0f172a" />
      <ellipse cx="118" cy="118" rx="10" ry="14" fill="#0f172a" />
      <circle cx="84" cy="120" r="4" fill="#f0abfc" />
      <circle cx="120" cy="120" r="4" fill="#f0abfc" />
      <path
        d="M88 148 Q100 160 112 148"
        fill="none"
        stroke="#e9d5ff"
        strokeWidth="2"
      />
      <rect
        x="72"
        y="168"
        width="56"
        height="36"
        rx="3"
        fill="#fef3c7"
        stroke="#a78bfa"
        strokeWidth="1.5"
        transform="rotate(-6 100 186)"
      />
      <path
        d="M80 178 h36 M84 186 h28 M88 194 h20"
        stroke="#7c3aed"
        strokeWidth="1.5"
      />
    </svg>
  );
}

/** 御獸：獸首＋爪印 */
export function BeastTotemSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 280" className={className} aria-hidden>
      <defs>
        <linearGradient id="b-fur" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fb7185" />
          <stop offset="45%" stopColor="#e11d48" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </linearGradient>
        <radialGradient id="b-glow" cx="50%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#fb7185" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="250" rx="64" ry="12" fill="#000" opacity="0.35" />
      <circle cx="100" cy="120" r="88" fill="url(#b-glow)" />
      <path
        d="M100 46 C130 50 152 78 148 118 C144 168 124 210 100 238 C76 210 56 168 52 118 C48 78 70 50 100 46 Z"
        fill="url(#b-fur)"
        stroke="#fecdd3"
        strokeWidth="2"
      />
      <path
        d="M62 72 L48 42 L78 62 Z M138 72 L152 42 L122 62 Z"
        fill="#9f1239"
        stroke="#fda4af"
        strokeWidth="1.5"
      />
      <ellipse cx="78" cy="120" rx="12" ry="10" fill="#450a0a" />
      <ellipse cx="122" cy="120" rx="12" ry="10" fill="#450a0a" />
      <circle cx="80" cy="121" r="4" fill="#fde68a" />
      <circle cx="124" cy="121" r="4" fill="#fde68a" />
      <path
        d="M100 128 L94 148 L100 144 L106 148 Z"
        fill="#fecdd3"
        stroke="#9f1239"
      />
      <path
        d="M78 162 Q100 178 122 162"
        fill="none"
        stroke="#fecdd3"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <g fill="#fda4af" opacity="0.85">
        <ellipse cx="70" cy="200" rx="7" ry="10" />
        <ellipse cx="88" cy="208" rx="6" ry="9" />
        <ellipse cx="112" cy="208" rx="6" ry="9" />
        <ellipse cx="130" cy="200" rx="7" ry="10" />
      </g>
    </svg>
  );
}

/** 打臉目標：對手剪影 */
export function FoeSilhouetteSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 320" className={className} aria-hidden>
      <defs>
        <linearGradient id="foe-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#64748b" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id="foe-edge" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#ef4444" stopOpacity="0.5" />
        </linearGradient>
      </defs>
      <ellipse cx="110" cy="300" rx="70" ry="14" fill="#000" opacity="0.4" />
      <path
        d="M110 36 C145 40 168 70 164 110 C160 145 148 160 148 175 L168 250 C172 268 158 278 140 274 L128 220 L110 290 L92 220 L80 274 C62 278 48 268 52 250 L72 175 C72 160 60 145 56 110 C52 70 75 40 110 36 Z"
        fill="url(#foe-fill)"
        stroke="url(#foe-edge)"
        strokeWidth="3"
      />
      <circle cx="90" cy="105" r="8" fill="#0f172a" />
      <circle cx="130" cy="105" r="8" fill="#0f172a" />
      <path
        d="M92 138 Q110 128 128 138"
        fill="none"
        stroke="#94a3b8"
        strokeWidth="3"
      />
      <path
        d="M70 70 L55 48 M150 70 L165 48"
        stroke="#f59e0b"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}

/** 旋轉法陣 */
export function ArrayCircleSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden>
      <defs>
        <linearGradient id="arr-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f59e0b" />
          <stop offset="50%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#ef4444" />
        </linearGradient>
      </defs>
      <circle
        cx="200"
        cy="200"
        r="180"
        fill="none"
        stroke="url(#arr-ring)"
        strokeWidth="3"
        opacity="0.85"
      />
      <circle
        cx="200"
        cy="200"
        r="150"
        fill="none"
        stroke="#a78bfa"
        strokeWidth="1.5"
        strokeDasharray="8 10"
        opacity="0.7"
      />
      <circle
        cx="200"
        cy="200"
        r="110"
        fill="none"
        stroke="#f59e0b"
        strokeWidth="2"
        opacity="0.8"
      />
      <polygon
        points="200,70 245,155 335,155 265,210 290,295 200,245 110,295 135,210 65,155 155,155"
        fill="none"
        stroke="#fde68a"
        strokeWidth="1.5"
        opacity="0.75"
      />
      <circle cx="200" cy="200" r="28" fill="#8b5cf6" opacity="0.35" />
      <circle
        cx="200"
        cy="200"
        r="18"
        fill="none"
        stroke="#f59e0b"
        strokeWidth="2"
      />
      {[0, 60, 120, 180, 240, 300].map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const x = 200 + Math.cos(rad) * 160;
        const y = 200 + Math.sin(rad) * 160;
        return (
          <circle
            key={deg}
            cx={x}
            cy={y}
            r="6"
            fill="#fbbf24"
            opacity="0.85"
          />
        );
      })}
    </svg>
  );
}

export function TrackTotemSvg({
  track,
  className,
}: {
  track: TrackId;
  className?: string;
}) {
  if (track === "wealth") return <WealthTotemSvg className={className} />;
  if (track === "ghost") return <GhostTotemSvg className={className} />;
  return <BeastTotemSvg className={className} />;
}
