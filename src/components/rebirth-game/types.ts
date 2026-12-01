import type { RebirthGameState, TalentLevels } from "@/lib/rebirth-game";

export type LocalSave = {
  displayName: string;
  realmStage: number;
  title: string;
  prestigeCount: number;
  prestigePoints: number;
  talents: TalentLevels;
  state: RebirthGameState;
  adFreeExpiresAt: string | null;
  seasonPassActive: boolean;
};

export const LOCAL_SAVE_KEY = "novaos.rebirth_game.local_v1";
/** 登入前備份；合併失敗時可還原，避免雲端空檔覆蓋訪客進度 */
export const GUEST_BACKUP_KEY = "novaos.rebirth_game.guest_backup_v1";

export function persistGuestSave(save: LocalSave): void {
  if (typeof window === "undefined") return;
  try {
    const raw = JSON.stringify(save);
    localStorage.setItem(LOCAL_SAVE_KEY, raw);
    localStorage.setItem(GUEST_BACKUP_KEY, raw);
  } catch {
    /* quota / private mode */
  }
}

export function readGuestSaveRaw(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return (
      localStorage.getItem(LOCAL_SAVE_KEY) ||
      localStorage.getItem(GUEST_BACKUP_KEY)
    );
  } catch {
    return null;
  }
}
