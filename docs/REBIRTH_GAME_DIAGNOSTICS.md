# 重生短劇 — 診斷對照（API／資料表／SQL）

永久頁面：`https://paycheck.com.de/rebirth-game`  
永久 API 前綴：`/api/rebirth-game`

## API 路由

| Method | Path | 用途 |
|--------|------|------|
| `GET` | `/api/rebirth-game/profile` | 讀取／**自動建立** `game_profiles` |
| `PUT` | `/api/rebirth-game/profile` | 僅改 `display_name` |
| `POST` | `/api/rebirth-game/action` | 伺服器權威動作（結算／升級／打臉／抽卡／轉生…） |
| `POST` | `/api/rebirth-game/merge` | 登入後合併訪客本地存檔 |
| `GET` | `/api/rebirth-game/leaderboard?track=&limit=` | 排行榜 |
| `POST` | `/api/rebirth-game/checkout` | 建立綠界訂單 |
| `POST` | `/api/rebirth-game/checkout/callback` | 綠界 Webhook／Return |

### `action` 可傳 `action` 值

`settle_offline` · `free_boost` · `upgrade` · `prestige` · `breakthrough` · `talent` · `trigger` · `summon` · `ack_terms` · `check_daily_pack`

錯誤回應會含：`error`（中文）、`code`（如 `DB_SCHEMA_MISSING`）、可選 `detail`。

## Supabase 資料表／檢視

| 名稱 | 角色 |
|------|------|
| `public.game_profiles` | **權威存檔**（分數、境界、`game_state` JSONB） |
| `public.game_leaderboard` | 排行榜 VIEW（讀 `game_profiles`） |
| `public.game_action_log` | 動作稽核（可選） |
| `public.profiles` | 母站帳號列（`ensureHubProfile`／綠界 seller_id） |
| `public.ecpay_processed_trades` | 綠界冪等 |

**寫入規則：** 客戶端 JWT **不可** INSERT `game_profiles`；分數 UPDATE 由 `service_role`（NovaOS API）寫入。Authenticated 僅能改自己的 `display_name`。

## 必備環境變數（Vercel Production）

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` ← 缺此金鑰會出現 `ADMIN_CREDS_MISSING`
- `NEXT_PUBLIC_BASE_URL=https://paycheck.com.de`

## 在 Supabase SQL Editor 執行

完整腳本（可重跑）：

```text
supabase/APPLY_REBIRTH_GAME.sql
```

（彙整 migrations `041` + `042` + `043`；抽卡說明見 `044_rebirth_game_gacha_terms.sql` 註解，圖鑑存在 `game_state` JSONB。）

### 快速自檢

```sql
-- 表是否存在
select to_regclass('public.game_profiles') as game_profiles,
       to_regclass('public.game_action_log') as game_action_log;

-- 自己的存檔（請改成你的 user uuid）
-- select * from public.game_profiles where user_id = 'YOUR_USER_UUID';

-- 排行榜 view
select * from public.game_leaderboard order by total_score desc limit 10;
```

### 常見錯誤 code

| code | 意思 | 處置 |
|------|------|------|
| `DB_SCHEMA_MISSING` | 尚未建表 | 執行 `APPLY_REBIRTH_GAME.sql` |
| `ADMIN_CREDS_MISSING` | 無 service role | 在 Vercel 設 `SUPABASE_SERVICE_ROLE_KEY` |
| `DB_RLS_INSERT` | INSERT 被擋 | 確認 API 用 service role，非 anon |
| `DB_FK` | 外鍵失敗 | 確認 `auth.users`／`profiles` 有列 |
| `AUTH_REQUIRED` | 未登入 | 走 `/login?next=/rebirth-game` |
| `ORIGIN_DENIED` | 來源被拒 | 僅允許 paycheck.com.de／本機 |

前端在雲端失敗時會：**保留本地可玩**、顯示診斷橫幅（含 `error`/`code`/`detail`），打臉改本地 fallback，不卡死畫面。

## 「遊戲動作失敗」＋數值全 0

常見成因：

1. **舊版 API** 只回 `{ error: "遊戲動作失敗" }` 不含 detail → 已改為 `classifyGameError` 回傳中文原因 + `code` + `detail`。
2. **雲端 `game_profiles` 空殼**（三系資產皆 0）→ `ensureGameProfile` / `grantStarterKitIfEmpty` 會補發 `STARTER_ASSETS`；動作路徑也會 `withStarterAssets`。
3. **自動 `settle_offline` 撞上合併後節流** → `settle_offline` 已排除最短間隔節流。
4. **畫面 +N/秒 但資產 0** → 產出公式在 Lv.0 仍有基底；資產需結算／打臉入帳。前端另有軟累積顯示，並在「重新載入伺服器存檔」後再自動結算一次。
