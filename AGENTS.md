# 拓新雲端 NovaOS — Agent 指引

## 專案定位

本 repo 是 **拓新雲端品牌主站**（`package.json` name: `novaos`），正式網址 https://paycheck.com.de。

子產品各自為**獨立專案／獨立 git history**：

| 產品 | 網址 | 獨立專案 |
|------|------|----------|
| NovaStore | https://novastore-omega.vercel.app | `novastore`（`ecosystem/sites.json`） |
| 拓脈預約 | https://taiwanbiz.vercel.app | 獨立站（repo 待綁） |
| 訂閱管家 | https://temporary-speedy-reef-cy4xhhu.vercel.app | 獨立站（repo 待綁） |
| Nova商譽寶 | https://paycheck.com.de/novashield | 主站內建模組（`/novashield`） |
| CalcBoom 算爆它 | https://paycheck.com.de/calcboom | 主站內建模組（`/calcboom`；金流走 `@/lib/payment` + `/api/ecpay`；條款 `/calcboom/terms`、隱私 `/calcboom/privacy`） |
| 拓房帶看通 | https://tuofang-tour.vercel.app | 獨立站（`tuofang-tour`；登入／註冊導主站；訂閱綠界） |
| 拓班 NovaShift | https://nova-shift-ten.vercel.app | 獨立站（`nova-shift`；總管 stats；帳號／綠界／LINE 共用） |
| 學務寶 | https://xuewubao.vercel.app | 獨立站（`xuewubao`；總管 stats；帳號／綠界／LINE 共用） |

## 一次改多站 vs 只改一站

- **一次改多站**：在本專案執行 `npm run ecosystem:sync`，到 `/agent/ecosystem-sites/<id>` 修改後，**在該子目錄內** `git push` 回子站 remote。
- **只改一站**：開啟該站自己的 Cursor／GitHub 專案即可；不要把子站原始碼 commit 進本 hub repo。

Checkout 放在主站目錄外（預設 `/agent/ecosystem-sites`），避免 Next build／tsc 掃到子站，也避免 git 歷史互相污染。

詳見 `ecosystem/README.md`。

## 平台管理者（必守）

- **站長帳號**：`archer0965@gmail.com`（SSOT：`src/lib/platform-admin.ts`）
- 主站：`isAdminEmail` + `ensureAdminProfile` → `plan_type: unlimited`、全模組開通、不過期
- 衛星站：本地白名單必須**永遠聯集**此 email（不可被 `ADMIN_EMAILS` 覆寫掉）；優先信任主站 `GET /api/subscription` 的 `isAdmin` / `fullAccess`
- **新增子站時**：複製／對齊 `platform-admin` 規則、解鎖最高方案、登記 `ecosystem/sites.json` + `product-ecosystem.ts`（見 `ecosystem/README.md`「新增子站」）

## 常用指令

```bash
npm run dev
npm run audit:sites
npm run ecosystem:sync
```
