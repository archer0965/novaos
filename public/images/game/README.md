# 重生短劇 · public/images/game

由 `scripts/generate-game-images.mjs` 產生的 2D 占位圖（SVG）。

## 目錄

- `avatars/` 境界立繪（realm-1 … realm-5）
- `icons/` HUD／按鈕／數值圖示
- `backgrounds/` 主背景與卡片底圖

## 換成精細立繪

1. 準備 PNG／WebP（建議：立繪 512×768、圖示 128×128、背景 1280×720、卡片 640×360）
2. **檔名保持不變**，只改副檔名亦可——但請同步更新 `src/components/rebirth-game/art/game-art.ts` 的路徑。
3. 最省事：直接覆蓋同路徑的 `.svg` 為同名 `.png`，並把 `game-art.ts` 裡對應字串改成 `.png`。
4. 元件皆走 `ArtSlot`／`GameArtImg`，`onError` 會回退到內建圖示，部署不會破圖。

重跑產生器：

```bash
node scripts/generate-game-images.mjs
```
