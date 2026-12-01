"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, Trophy } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatBigNumber } from "@/lib/rebirth-game";
import { cn } from "@/lib/utils";

type BoardRow = {
  user_id: string;
  display_name: string;
  title: string;
  realm_stage: number;
  wealth_score: number | string;
  ghost_score: number | string;
  beast_score: number | string;
  total_score: number | string;
  prestige_count: number;
};

const BOARDS = [
  { id: "wealth", label: "神豪榜", column: "wealth_score" as const },
  { id: "ghost", label: "御鬼榜", column: "ghost_score" as const },
  { id: "beast", label: "御獸榜", column: "beast_score" as const },
  {
    id: "total",
    label: "萬界至尊榜",
    short: "至尊榜",
    column: "total_score" as const,
  },
] as const;

function medalFor(rank: number) {
  if (rank === 1) return { emoji: "🥇", className: "text-amber-300" };
  if (rank === 2) return { emoji: "🥈", className: "text-slate-200" };
  if (rank === 3) return { emoji: "🥉", className: "text-orange-300" };
  return { emoji: `#${rank}`, className: "text-white/50" };
}

export function LeaderboardPanel({
  userId,
  authenticated,
  embedded,
}: {
  userId: string | null;
  authenticated: boolean;
  embedded?: boolean;
}) {
  const [track, setTrack] = useState<(typeof BOARDS)[number]["id"]>("total");
  const [rows, setRows] = useState<BoardRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/rebirth-game/leaderboard?track=${track}&limit=30`
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "排行榜讀取失敗");
        if (!cancelled) setRows((data.rows || []) as BoardRow[]);
      } catch (err) {
        if (!cancelled) {
          setRows([]);
          setError(err instanceof Error ? err.message : "排行榜讀取失敗");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [track]);

  const board = BOARDS.find((b) => b.id === track) || BOARDS[3];
  const myRank = useMemo(() => {
    if (!userId) return null;
    const idx = rows.findIndex((r) => r.user_id === userId);
    return idx >= 0 ? idx + 1 : null;
  }, [rows, userId]);

  const myRow = userId ? rows.find((r) => r.user_id === userId) : null;

  return (
    <section
      className={
        embedded
          ? "min-w-0"
          : "rebirth-panel rebirth-keep-glow rebirth-glow-gold rounded-2xl bg-[#0e1424]/90 p-3 sm:rounded-3xl sm:p-4 md:p-5"
      }
    >
      <div className={embedded ? "mb-2" : "mb-3"}>
        <div className="flex flex-wrap items-center gap-2">
          <Trophy className="h-5 w-5 text-amber-300" />
          <h2 className="rebirth-title-glow font-display text-xl font-semibold">
            【萬界至尊榜】
          </h2>
        </div>
        <p className="mt-1 text-sm text-white/55">
          金銀銅榮譽榜單 · 登入並同步存檔後才會上榜
        </p>
      </div>

      <Tabs value={track} onValueChange={(v) => setTrack(v as typeof track)}>
        <TabsList className="rebirth-tab-strip mb-4 h-auto bg-black/30 p-1">
          {BOARDS.map((b) => (
            <TabsTrigger
              key={b.id}
              value={b.id}
              className="rebirth-touch shrink-0 data-[state=active]:bg-amber-400 data-[state=active]:text-slate-950 data-[state=active]:shadow-[0_0_16px_rgba(245,158,11,0.35)]"
            >
              {"short" in b ? (
                <>
                  <span className="sm:hidden">{b.short}</span>
                  <span className="hidden sm:inline">{b.label}</span>
                </>
              ) : (
                b.label
              )}
            </TabsTrigger>
          ))}
        </TabsList>

        {BOARDS.map((b) => (
          <TabsContent
            key={b.id}
            value={b.id}
            className="mt-0 min-h-[10rem] outline-none"
          >
            {loading ? (
              <div className="flex min-h-[10rem] items-center gap-2 py-8 text-sm text-white/60">
                <Loader2 className="h-4 w-4 animate-spin" />
                載入榮譽榜…
              </div>
            ) : error ? (
              <p className="py-6 text-sm text-rose-300">{error}</p>
            ) : rows.length === 0 ? (
              <p className="py-6 text-sm text-white/50">
                尚無上榜資料。登入並同步存檔後即可競爭。
              </p>
            ) : (
              <ul className="space-y-2">
                {rows.map((row, index) => {
                  const mine = row.user_id === userId;
                  const score = Number(row[b.column]) || 0;
                  const rank = index + 1;
                  const medal = medalFor(rank);
                  return (
                    <li
                      key={row.user_id}
                      className={cn(
                        "rebirth-game-card flex items-center gap-3 px-3 py-2.5",
                        rank === 1 && "rebirth-glow-gold",
                        rank === 2 && "border border-slate-300/30",
                        rank === 3 && "rebirth-glow-crimson",
                        mine && "ring-1 ring-amber-300/50"
                      )}
                    >
                      <span
                        className={cn(
                          "w-10 shrink-0 text-center text-lg font-black tabular-nums",
                          medal.className
                        )}
                      >
                        {medal.emoji}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-white">
                          {row.display_name || "無名旅人"}
                          {mine ? "（你）" : ""}
                        </p>
                        <p className="truncate text-xs text-amber-100/60">
                          【{row.title}】
                        </p>
                      </div>
                      <p className="shrink-0 font-display text-sm font-semibold tabular-nums text-amber-200">
                        {formatBigNumber(score)}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </TabsContent>
        ))}
      </Tabs>

      <div className="mt-4 rounded-2xl border border-dashed border-amber-400/25 bg-black/25 px-4 py-3 text-sm text-white/70">
        {!authenticated ? (
          <p>目前為訪客。登入後可同步存檔並顯示你的排名。</p>
        ) : myRank ? (
          <p>
            你在「{board.label}」目前第{" "}
            <span className="font-semibold tabular-nums text-amber-200">
              {myRank}
            </span>{" "}
            名
            {myRow
              ? ` · ${formatBigNumber(Number(myRow[board.column]) || 0)}`
              : ""}
          </p>
        ) : (
          <p>尚未出現在本頁榜單（可能尚未同步，或排名在前 30 名外）。</p>
        )}
      </div>
    </section>
  );
}
