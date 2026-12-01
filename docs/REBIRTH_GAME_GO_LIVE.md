# 重生短劇放置遊戲 — 上線核對清單

**永久網址（不得變更）：** `https://paycheck.com.de/rebirth-game`  
**永久綠界 ReturnURL／Webhook：** `https://paycheck.com.de/api/rebirth-game/checkout/callback`

之後任何功能更新、重構、重新部署都只能改同路徑內容，禁止改路徑、禁止另開新網址、禁止 301／302 換址。常數鎖定於 `REBIRTH_GAME_PERMANENT_PATH` / `deploy.config.json` → `permanentPaths`。

資安稽核與防護細節見 `docs/REBIRTH_GAME_SECURITY.md`。

## 抽卡／條款（044）

1. ☐ `game_state.gacha` 含 `pity_ssr_count`／`pity_ur_count`／`owned`（轉生保留）
2. ☐ 遊戲頁「召喚抽卡」可見小保底 30／大保底 90 與機率說明
3. ☐ 首次進場與商城結帳前可開啟並確認「遊戲規則／服務條款／付費須知」
4. ☐ 御鬼／御獸榜分數含圖鑑戰力（後端 `scoresFromState`）

## 1. 環境變數（Vercel Production）

| 變數 | 用途 | 檢查 |
|------|------|------|
| `NEXT_PUBLIC_BASE_URL` | 必須為 `https://paycheck.com.de`（綠界 Return／ClientBack） | ☐ |
| `NEXT_PUBLIC_SUPABASE_URL` | Auth／DB | ☐ |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 前端／middleware session | ☐ |
| `SUPABASE_SERVICE_ROLE_KEY` | action／merge／checkout callback 寫入 | ☐ |
| `ECPAY_MERCHANT_ID` / `ECPAY_HASH_KEY` / `ECPAY_HASH_IV` | 正式全方位金流金鑰 | ☐ |
| `ECPAY_STAGE` | Production 設 `false` | ☐ |
| `ECPAY_CHOOSE_PAYMENT` | 建議 `ALL`（Credit 未開通時避免 10200074） | ☐ |

## 2. Supabase

1. ☐ 套用 DB：在 SQL Editor 執行 `supabase/APPLY_REBIRTH_GAME.sql`（或依序 041→042→043）
2. ☐ Authentication → Providers：啟用 **Email** 與 **Google**
3. ☐ Redirect URLs 含：
   - `https://paycheck.com.de/auth/callback`
   - 本機：`http://localhost:3000/auth/callback`
4. ☐ 確認 `game_leaderboard` 可被 `anon`/`authenticated` SELECT
5. ☐ 確認一般 user JWT **無法** INSERT `game_profiles`、也無法 UPDATE 分數欄位（僅能改 `display_name`）
6. ☐ （可選）呼叫 RPC：`select game_daily_pack_eligible();`

## 3. 綠界後台

1. ☐ 商店代號與 Vercel Hash 成對（全方位金流，非物流）
2. ☐ ReturnURL 允許／指向：`https://paycheck.com.de/api/rebirth-game/checkout/callback`
3. ☐ 測試環境先用 `ECPAY_STAGE=true` 走完再開正式

CustomField2 範例：

- `rebirth_game:ad_free_monthly`
- `rebirth_game:season_pass`
- `rebirth_game:daily_pack:50`

## 4. NovaOS 導覽／登入

1. ☐ 總控選單／桌面捷徑可見「重生短劇」→ `/rebirth-game`
2. ☐ 遊戲頁「登入／免費開始／快速登入」皆帶 `next=/rebirth-game`，登入後回到遊戲頁（不可掉到 `/dashboard`）
3. ☐ Google OAuth／Email 登入完成後同樣回到 `/rebirth-game`
4. ☐ 未登入可本地試玩；導向登入前會寫入 `localStorage`＋guest backup
5. ☐ 登入後自動 merge：尚未合併且（雲端全新或訪客進度≥雲端）→ 匯入訪客；已合併或雲端較新 → 伺服器為準且不洗掉較新雲端

## 5. 功能測試步驟

### A. $50 月卡

1. 登入 → 商城 → 免廣告月卡 → 綠界付款成功  
2. ☐ Webhook 回 `1|OK`；`game_profiles.ad_free_expires_at` ≈ now+30 天  
3. ☐ **重送同一筆 MerchantTradeNo**：到期日不變（冪等）  
4. ☐ 再買一次：到期日自「既有到期」再 +30 天  

### B. 轉生與伺服器校驗

1. ☐ 未達門檻呼叫 `POST /api/rebirth-game/action` `{action:"prestige"}` → 4xx  
2. ☐ 達成後轉生：PP 增加、三系重置、冷卻生效  
3. ☐ 前端直接改 localStorage 再「重新載入」→ 分數回到伺服器值  

### C. 三榜 + 總榜

1. ☐ 神豪／御鬼／御獸／萬界至尊 依對應欄位 DESC  
2. ☐ 下方顯示自己的名次（需已同步雲端）  
3. ☐ PostgREST 無法自行 UPDATE `wealth_score` 灌榜  

### D. 每日限購包

1. ☐ 購買成功後 `dailyPackPurchases=1`；同日再 checkout → 429  
2. ☐ Webhook 重送不重複發材料  

### E. 離線結算

1. ☐ 登入後結算依伺服器 `lastSettledAt`；竄改客戶端時間無效  
2. ☐ 超過 8 小時部分降為 10%；牆上上限 72 小時  

## 6. 建置指令（發版前）

```bash
npm run verify:rebirth-game
npx tsc --noEmit
npm run build
```
