import { LocalSoloGame } from "@/components/rebirth-game/local-solo-game";
import { REBIRTH_GAME_PERMANENT_URL } from "@/lib/rebirth-game";

/**
 * 永久公開頁面：https://paycheck.com.de/rebirth-game
 * 純前端 LocalStorage 單機版（不連線 game API／Supabase 存檔）。
 */
export const dynamic = "force-static";

export const metadata = {
  title: "重生短劇放置遊戲",
  description:
    "拓新雲端 NovaOS · 重生短劇放置遊戲（純前端單機版）。掛機養成、打臉爆發與轉生；進度保存在瀏覽器 LocalStorage。",
  alternates: { canonical: REBIRTH_GAME_PERMANENT_URL },
};

export default function RebirthGamePage() {
  return <LocalSoloGame />;
}
