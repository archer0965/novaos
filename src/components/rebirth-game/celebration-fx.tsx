"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";

export type CelebrationKind = "upgrade" | "breakthrough" | "prestige" | "summon";

export type CelebrationPayload = {
  id: string;
  kind: CelebrationKind;
  title: string;
  subtitle?: string;
};

const KIND_STYLE: Record<
  CelebrationKind,
  { ring: string; glow: string; emoji: string }
> = {
  upgrade: {
    ring: "from-amber-300 via-yellow-200 to-orange-400",
    glow: "rgba(245,158,11,0.55)",
    emoji: "✦",
  },
  breakthrough: {
    ring: "from-fuchsia-300 via-amber-200 to-violet-400",
    glow: "rgba(167,139,250,0.6)",
    emoji: "破",
  },
  prestige: {
    ring: "from-amber-200 via-yellow-100 to-amber-400",
    glow: "rgba(251,191,36,0.65)",
    emoji: "轉",
  },
  summon: {
    ring: "from-violet-300 via-fuchsia-200 to-amber-300",
    glow: "rgba(139,92,246,0.55)",
    emoji: "召",
  },
};

export function CelebrationFx({
  event,
  onDone,
}: {
  event: CelebrationPayload | null;
  onDone: () => void;
}) {
  const particles = useMemo(() => {
    if (!event) return [];
    return Array.from({ length: 18 }, (_, i) => ({
      id: `${event.id}-${i}`,
      x: (Math.random() - 0.5) * 280,
      y: -40 - Math.random() * 180,
      delay: Math.random() * 0.2,
      rotate: Math.random() * 360,
      size: 4 + Math.random() * 7,
      color:
        i % 3 === 0
          ? "#F59E0B"
          : i % 3 === 1
            ? "#8B5CF6"
            : "#EF4444",
    }));
  }, [event]);

  useEffect(() => {
    if (!event) return;
    const t = window.setTimeout(onDone, 1600);
    return () => window.clearTimeout(t);
  }, [event, onDone]);

  return (
    <AnimatePresence>
      {event ? (
        <motion.div
          key={event.id}
          className="pointer-events-none fixed inset-0 z-[80] flex items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div
            className="absolute inset-0 bg-slate-950/45"
            style={{
              boxShadow: `inset 0 0 120px ${KIND_STYLE[event.kind].glow}`,
            }}
          />
          {particles.map((p) => (
            <motion.span
              key={p.id}
              className="absolute rounded-full"
              style={{
                width: p.size,
                height: p.size,
                background: p.color,
                boxShadow: `0 0 10px ${p.color}`,
              }}
              initial={{ opacity: 0, x: 0, y: 20, scale: 0.4 }}
              animate={{
                opacity: [0, 1, 0],
                x: p.x,
                y: p.y,
                rotate: p.rotate,
                scale: [0.4, 1.2, 0.2],
              }}
              transition={{ duration: 1.2, delay: p.delay, ease: "easeOut" }}
            />
          ))}
          <motion.div
            className={`relative mx-4 max-w-sm rounded-3xl border border-white/20 bg-[#0e1424]/95 px-6 py-5 text-center shadow-2xl`}
            style={{
              boxShadow: `0 0 48px ${KIND_STYLE[event.kind].glow}`,
            }}
            initial={{ scale: 0.7, y: 24, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 22 }}
          >
            <div
              className={`mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br ${KIND_STYLE[event.kind].ring} text-xl font-black text-slate-950`}
            >
              {KIND_STYLE[event.kind].emoji}
            </div>
            <p className="rebirth-title-glow font-display text-2xl font-semibold">
              {event.title}
            </p>
            {event.subtitle ? (
              <p className="mt-2 text-sm text-white/70">{event.subtitle}</p>
            ) : null}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export function useCelebrationQueue() {
  const [event, setEvent] = useState<CelebrationPayload | null>(null);

  const celebrate = useMemo(
    () => (kind: CelebrationKind, title: string, subtitle?: string) => {
      setEvent({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        kind,
        title,
        subtitle,
      });
    },
    []
  );

  const clear = useMemo(() => () => setEvent(null), []);

  return {
    event,
    celebrate,
    clear,
  };
}
