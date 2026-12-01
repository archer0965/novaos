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
