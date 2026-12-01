/** 外部 2D 圖檔路徑（放到 public/ 後即自動覆蓋 SVG） */
export const REBIRTH_ART = {
  backdrop: "/images/rebirth-game/stage/backdrop.webp",
  array: "/images/rebirth-game/stage/array.webp",
  foe: "/images/rebirth-game/stage/foe.webp",
  heroWealth: "/images/rebirth-game/stage/hero-wealth.webp",
  heroGhost: "/images/rebirth-game/stage/hero-ghost.webp",
  heroBeast: "/images/rebirth-game/stage/hero-beast.webp",
  trackWealth: "/images/rebirth-game/tracks/wealth.webp",
  trackGhost: "/images/rebirth-game/tracks/ghost.webp",
  trackBeast: "/images/rebirth-game/tracks/beast.webp",
} as const;

export function unitArtPath(pool: string, unitId: string) {
  return `/images/rebirth-game/units/${pool}-${unitId}.webp`;
}
