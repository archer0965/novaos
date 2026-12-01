/**
 * 遊戲 HUD／數值卡／境界立繪路徑（public/images/game/）
 * 換成精細立繪：覆蓋同路徑檔案，或改副檔名並更新此表。
 */

export const GAME_ART_BASE = "/images/game";

export const GAME_AVATARS = {
  1: `${GAME_ART_BASE}/avatars/realm-1-fanren.svg`,
  2: `${GAME_ART_BASE}/avatars/realm-2-dushi.svg`,
  3: `${GAME_ART_BASE}/avatars/realm-3-wanjie.svg`,
  4: `${GAME_ART_BASE}/avatars/realm-4-zhutian.svg`,
  5: `${GAME_ART_BASE}/avatars/realm-5-wushang.svg`,
} as const;

export function realmAvatarSrc(stage: number): string {
  const key = Math.min(5, Math.max(1, Math.floor(stage || 1))) as
    | 1
    | 2
    | 3
    | 4
    | 5;
  return GAME_AVATARS[key];
}

export const GAME_ICONS = {
  wealth: `${GAME_ART_BASE}/icons/icon-wealth.svg`,
  ghost: `${GAME_ART_BASE}/icons/icon-ghost.svg`,
  beast: `${GAME_ART_BASE}/icons/icon-beast.svg`,
  total: `${GAME_ART_BASE}/icons/icon-total.svg`,
  prestige: `${GAME_ART_BASE}/icons/icon-prestige.svg`,
  monthCard: `${GAME_ART_BASE}/icons/icon-month-card.svg`,
  shop: `${GAME_ART_BASE}/icons/icon-shop.svg`,
  home: `${GAME_ART_BASE}/icons/icon-home.svg`,
  reload: `${GAME_ART_BASE}/icons/icon-reload.svg`,
  login: `${GAME_ART_BASE}/icons/icon-login.svg`,
} as const;

export const GAME_BACKGROUNDS = {
  main: `${GAME_ART_BASE}/backgrounds/main.svg`,
  hudPanel: `${GAME_ART_BASE}/backgrounds/hud-panel.svg`,
  cardWealth: `${GAME_ART_BASE}/backgrounds/card-wealth.svg`,
  cardGhost: `${GAME_ART_BASE}/backgrounds/card-ghost.svg`,
  cardBeast: `${GAME_ART_BASE}/backgrounds/card-beast.svg`,
  cardTotal: `${GAME_ART_BASE}/backgrounds/card-total.svg`,
} as const;

export type ScoreArtKey = "wealth" | "ghost" | "beast" | "total";

export const SCORE_CARD_ART: Record<
  ScoreArtKey,
  { icon: string; background: string; label: string }
> = {
  wealth: {
    icon: GAME_ICONS.wealth,
    background: GAME_BACKGROUNDS.cardWealth,
    label: "神豪資產",
  },
  ghost: {
    icon: GAME_ICONS.ghost,
    background: GAME_BACKGROUNDS.cardGhost,
    label: "御鬼戰力",
  },
  beast: {
    icon: GAME_ICONS.beast,
    background: GAME_BACKGROUNDS.cardBeast,
    label: "御獸評分",
  },
  total: {
    icon: GAME_ICONS.total,
    background: GAME_BACKGROUNDS.cardTotal,
    label: "綜合總分",
  },
};
