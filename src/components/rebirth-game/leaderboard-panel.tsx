"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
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
  { id: "total", label: "萬界至尊榜", short: "總榜", column: "total_score" as const },
] as const;

export function LeaderboardPanel({
  userId,
  authenticated,
  embedded,
}: {
  userId: string | null;
  authenticated: boolean;
  /** 包在外層 Tabs 時去掉雙重邊框 */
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
          : "rebirth-panel rounded-2xl border border-white/10 bg-[#0b1224]/85 p-3 sm:rounded-3xl sm:p-4 md:p-5"
      }
    >
      <div className={embedded ? "mb-2" : "mb-3"}>
        {!embedded ? (
          <h2 className="font-display text-xl text-white">排行榜</h2>
        ) : null}
        <p className="text-sm text-white/55">
          3 分榜 + 1 總榜。登入並同步存檔後才會出現在榜上。
        </p>
      </div>

      <Tabs
        value={track}
        onValueChange={(v) => setTrack(v as typeof track)}
      >
        <TabsList className="rebirth-tab-strip mb-4 h-auto bg-white/5 p-1">
          {BOARDS.map((b) => (
            <TabsTrigger
              key={b.id}
              value={b.id}
              className="rebirth-touch shrink-0 data-[state=active]:bg-sky-400 data-[state=active]:text-slate-950"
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
          <TabsContent key={b.id} value={b.id} className="mt-0 min-h-[10rem] outline-none">
            {loading ? (
              <div className="flex min-h-[10rem] items-center gap-2 py-8 text-sm text-white/60">
                <Loader2 className="h-4 w-4 animate-spin" />
                載入中…
              </div>
            ) : error ? (
              <p className="py-6 text-sm text-rose-300">{error}</p>
            ) : rows.length === 0 ? (
              <p className="py-6 text-sm text-white/50">
                尚無上榜資料。登入並同步存檔後即可競爭。
              </p>
            ) : (
              <>
                {/* Mobile cards — no horizontal scroll */}
                <ul className="space-y-2 md:hidden">
                  {rows.map((row, index) => {
                    const mine = row.user_id === userId;
                    const score = Number(row[b.column]) || 0;
                    return (
                      <li
                        key={row.user_id}
                        className={cn(
                          "rounded-2xl border px-3 py-2.5",
                          mine
                            ? "border-amber-400/30 bg-amber-400/10 text-amber-50"
                            : "border-white/10 bg-white/[0.03] text-white/85"
                        )}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">
                              <span className="mr-2 tabular-nums text-white/50">
                                #{index + 1}
                              </span>
                              {row.display_name || "無名旅人"}
                              {mine ? "（你）" : ""}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-white/50">
                              {row.title}
                            </p>
                          </div>
                          <p className="shrink-0 font-medium tabular-nums">
                            {formatBigNumber(score)}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {/* Desktop table */}
                <div className="hidden overflow-hidden rounded-2xl border border-white/10 md:block">
                  <table className="w-full table-fixed text-left text-sm">
                    <thead className="bg-white/5 text-xs text-white/50">
                      <tr>
                        <th className="w-16 px-3 py-2 font-medium">名次</th>
                        <th className="px-3 py-2 font-medium">玩家</th>
                        <th className="w-[28%] px-3 py-2 font-medium">稱號</th>
                        <th className="w-28 px-3 py-2 font-medium text-right">
                          數值
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row, index) => {
                        const mine = row.user_id === userId;
                        const score = Number(row[b.column]) || 0;
                        return (
                          <tr
                            key={row.user_id}
                            className={
                              mine
                                ? "bg-amber-400/10 text-amber-50"
                                : "border-t border-white/5 text-white/80"
                            }
                          >
                            <td className="px-3 py-2 tabular-nums">
                              {index + 1}
                            </td>
                            <td className="truncate px-3 py-2">
                              {row.display_name || "無名旅人"}
                              {mine ? "（你）" : ""}
                            </td>
                            <td className="truncate px-3 py-2 text-white/60">
                              {row.title}
                            </td>
                            <td className="px-3 py-2 text-right font-medium tabular-nums">
                              {formatBigNumber(score)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </TabsContent>
        ))}
      </Tabs>

      <div className="mt-4 rounded-2xl border border-dashed border-white/15 bg-black/20 px-4 py-3 text-sm text-white/70">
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
