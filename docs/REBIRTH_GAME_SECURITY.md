# 重生短劇放置遊戲 — 資安稽核與防護

永久網址：`https://paycheck.com.de/rebirth-game`  
權威存檔：`public.game_profiles`（僅 service_role／後端 API 可寫數值）

## 稽核結論（對照需求）

| 需求 | 狀態 | 實作位置 |
|------|------|----------|
| 1. 伺服器為唯一真理；禁止前端傳金幣／分數 | **已強化** | `action` 僅接受 `action`/`track`/`claimDouble`（`.strict()`）；竄改鍵 → `TAMPER_REJECTED`；RLS trigger 擋 PostgREST 直寫 |
| 2. Rate limit + Session | **已強化** | 進程限流 + `game_state.authority` 節流；寫入 API 皆 `getUser()` |
| 3. 伺服器時間／物理極限 | **已強化** | `settle_offline` 用 `new Date()`；未來 `lastSettledAt` 歸零；轉生／突破／merge 跑 `assertAssetsWithinPhysics` |
| 4. 綠界簽章／金額／冪等 | **已強化** | `CheckMacValue`；金額必須吻合目錄價；`ecpay_processed_trades` 冪等；固定價 SKU 拒自訂 amount |
| 5. iframe／CORS | **已強化** | `X-Frame-Options` + CSP `frame-ancestors 'self'`；遊戲 API Origin 白名單 |

## 攻擊面與對策

### 前端 Console／記憶體竄改
- 登入後進度寫入只走 `POST /api/rebirth-game/action`。
- 夾帶 `wealthAssets`、`prestige_points`、`game_state` 等 → 400 + `security:tamper_payload_rejected` 日誌。
- DB trigger `game_profiles_enforce_server_authority`：authenticated 只能改 `display_name`。

### 腳本爆刷
- API 層：`action` 6/秒、90/分；`merge` 5/分；`checkout` 8/分；`leaderboard` 30/分／IP。
- 存檔層：`ACTION_MIN_INTERVAL_MS`、每秒／每分計數、trigger 450ms／40 次／分。

### 改系統時間刷離線
- 結算錨點與 `now` 皆伺服器端；牆上時間上限 72h；未來時間戳視為 0 收益。

### 偽造成功付款
- Webhook：`/api/rebirth-game/checkout/callback`（永久路徑，非另開 `/api/payment/webhook`）。
- 驗 `CheckMacValue`；`TradeAmt` 必須等於後端 SKU 價；同 `MerchantTradeNo` 只發貨一次。

### iframe 套殼
- 全站 CSP `frame-ancestors 'self'` + `X-Frame-Options: SAMEORIGIN`。
- 遊戲 API：非允許 Origin → 403 `ORIGIN_DENIED`（綠界 callback 除外）。

## 殘餘風險（誠實邊界）

1. **訪客本地試玩**仍可在瀏覽器改數值；上雲後經 merge 硬上限＋物理極限夾殺，且每帳僅一次匯入。
2. **Serverless 進程內 Rate Limit** 在多實例下為最佳努力；權威節流寫在 `game_state.authority`。
3. 需在正式 Supabase 套用 `APPLY_REBIRTH_GAME.sql`，否則 RLS／`game_action_log` 未生效。

## 驗證建議

```bash
npm run verify:rebirth-game
# 未登入寫入應 401
curl -i -X POST https://paycheck.com.de/api/rebirth-game/action \
  -H 'content-type: application/json' \
  -d '{"action":"upgrade","track":"wealth","wealthAssets":99999999}'
# 預期：401 或（已登入）TAMPER_REJECTED
```
