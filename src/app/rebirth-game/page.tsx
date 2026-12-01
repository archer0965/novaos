import { Suspense } from "react";
import { AuthSessionKeeper } from "@/components/auth-session-keeper";
import { RebirthGameClient } from "@/components/rebirth-game/rebirth-game-client";
import { REBIRTH_GAME_PERMANENT_URL } from "@/lib/rebirth-game";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

// Permanent public route: keep this file under src/app/rebirth-game/

export const metadata = {
  title: "重生短劇放置遊戲",
  description:
    "掛機養成、境界突破與轉生天賦。未登入可本地試玩；存檔同步、排行榜與購買請登入母站帳號。",
  alternates: { canonical: REBIRTH_GAME_PERMANENT_URL },
};

export default async function RebirthGamePage() {
  let userId: string | null = null;
  let displayName: string | null = null;

  if (
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      userId = user?.id ?? null;
      displayName =
        (user?.user_metadata?.shop_name as string | undefined) ||
        user?.email?.split("@")[0] ||
        null;
    } catch {
      /* local preview without auth env */
    }
  }

  return (
    <>
      <AuthSessionKeeper />
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#05070f] text-amber-200/80">
            載入重生短劇…
          </div>
        }
      >
        <RebirthGameClient
          initialUserId={userId}
          initialDisplayName={displayName}
        />
      </Suspense>
    </>
  );
}
