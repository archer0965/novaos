# 重生短劇 2D 圖檔替換槽

把 AI／外包產出的 2D PNG／WebP 放到對應路徑即可覆蓋 SVG fallback。  
檔名需完全一致；元件會先嘗試載入圖片，失敗才顯示內建 SVG。

## 舞台

| 路徑 | 用途 |
|------|------|
| `stage/backdrop.webp` | 場景背景 |
| `stage/array.webp` | 法陣／光環 |
| `stage/foe.webp` | 打臉目標立繪 |
| `stage/hero-wealth.webp` | 神豪側剪影 |
| `stage/hero-ghost.webp` | 御鬼側剪影 |
| `stage/hero-beast.webp` | 御獸側剪影 |

## 三系卡牌圖騰

| 路徑 | 用途 |
|------|------|
| `tracks/wealth.webp` | 神豪卡面 |
| `tracks/ghost.webp` | 御鬼卡面 |
| `tracks/beast.webp` | 御獸卡面 |

## 抽卡單位（可選，之後依 unit id 擴充）

`units/<pool>-<unitId>.webp`（例：`units/ghost-g001.webp`）

建議尺寸：卡面 512×720、舞台立繪 768×1024、法陣 1024×1024。
