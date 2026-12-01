import { TRACK_LABELS, type TrackId } from "@/lib/rebirth-game/constants";
import { sanitizeNumber } from "@/lib/rebirth-game/bignum";
import {
  normalizeTalentLevels,
  type TalentLevels,
} from "@/lib/rebirth-game/game-state";

/** PP 升級成本：3 * (1.5 ^ level)，至少 1 */
export function talentUpgradeCost(level: number): number {
  const lv = Math.max(0, Math.floor(sanitizeNumber(level, 0)));
  return Math.max(1, Math.floor(3 * Math.pow(1.5, lv)));
}

export function canSpendPpOnTalent(input: {
  talents: TalentLevels;
  prestigePoints: number;
  track: TrackId;
}): { ok: boolean; cost: number; reason?: string; nextLevel: number } {
  const talents = normalizeTalentLevels(input.talents);
  const current = talents[input.track];
  const cost = talentUpgradeCost(current);
  const pp = Math.max(0, sanitizeNumber(input.prestigePoints, 0));
  if (pp < cost) {
    return {
      ok: false,
      cost,
      nextLevel: current + 1,
      reason: `PP 不足（需 ${cost}，目前 ${Math.floor(pp)}）`,
    };
  }
  return { ok: true, cost, nextLevel: current + 1 };
}

export function spendPpOnTalent(input: {
  talents: TalentLevels;
  prestigePoints: number;
  track: TrackId;
}): {
  talents: TalentLevels;
  prestigePoints: number;
  cost: number;
  track: TrackId;
  label: string;
} {
  const check = canSpendPpOnTalent(input);
  if (!check.ok) {
    throw new Error(check.reason || "無法升級天賦");
  }
  const talents = normalizeTalentLevels(input.talents);
  talents[input.track] += 1;
  return {
    talents,
    prestigePoints: Math.max(0, input.prestigePoints - check.cost),
    cost: check.cost,
    track: input.track,
    label: TRACK_LABELS[input.track],
  };
}

export function talentEffectBlurb(track: TrackId, level: number): string {
  const pct = Math.max(0, Math.floor(level)) * 5;
  const ppBonus = Math.max(0, Math.floor(level)) * 2;
  return `${TRACK_LABELS[track]}產出 +${pct}%｜轉生 PP +${ppBonus}%`;
}
