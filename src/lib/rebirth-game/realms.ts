import {
  REALM_BREAKTHROUGH,
  REALM_STAGES,
  realmTitle,
  type RealmStage,
} from "@/lib/rebirth-game/constants";
import { clampNonNegative, sanitizeNumber } from "@/lib/rebirth-game/bignum";
import type { RebirthGameState } from "@/lib/rebirth-game/game-state";

export type BreakthroughRequirement = {
  toStage: RealmStage;
  title: string;
  minPrestige: number;
  minTotalScore: number;
  materialsRequired: number;
};

export function listBreakthroughRequirements(): BreakthroughRequirement[] {
  return (Object.keys(REALM_BREAKTHROUGH) as unknown as Array<
    keyof typeof REALM_BREAKTHROUGH
  >).map((key) => {
    const toStage = Number(key) as RealmStage;
    const req = REALM_BREAKTHROUGH[key];
    return {
      toStage,
      title: realmTitle(toStage),
      minPrestige: req.minPrestige,
      minTotalScore: req.minTotalScore,
      materialsRequired: req.materialsRequired,
    };
  });
}

export function canBreakthrough(input: {
  realmStage: number;
  prestigeCount: number;
  totalScore: number;
  state: RebirthGameState;
}): { ok: boolean; reason?: string; requirement?: BreakthroughRequirement } {
  const current = Math.max(
    1,
    Math.min(5, Math.floor(sanitizeNumber(input.realmStage, 1)))
  );
  if (current >= 5) {
    return { ok: false, reason: "已達最高境界：無上神明" };
  }
  const toStage = (current + 1) as RealmStage;
  const req = REALM_BREAKTHROUGH[toStage as keyof typeof REALM_BREAKTHROUGH];
  if (!req) {
    return { ok: false, reason: "找不到下一境界條件" };
  }
  const requirement: BreakthroughRequirement = {
    toStage,
    title: realmTitle(toStage),
    minPrestige: req.minPrestige,
    minTotalScore: req.minTotalScore,
    materialsRequired: req.materialsRequired,
  };

  if (input.prestigeCount < req.minPrestige) {
    return {
      ok: false,
      reason: `需累計轉生 ${req.minPrestige} 次（目前 ${input.prestigeCount}）`,
      requirement,
    };
  }
  if (clampNonNegative(input.totalScore) < req.minTotalScore) {
    return {
      ok: false,
      reason: `總戰力需達 ${req.minTotalScore}`,
      requirement,
    };
  }
  if (input.state.breakthroughMaterials < req.materialsRequired) {
    return {
      ok: false,
      reason: `突破材料不足（需 ${req.materialsRequired}，目前 ${input.state.breakthroughMaterials}）`,
      requirement,
    };
  }
  return { ok: true, requirement };
}

export function applyBreakthrough(input: {
  realmStage: number;
  prestigeCount: number;
  totalScore: number;
  state: RebirthGameState;
}): {
  realmStage: number;
  title: string;
  state: RebirthGameState;
} {
  const check = canBreakthrough(input);
  if (!check.ok || !check.requirement) {
    throw new Error(check.reason || "無法突破境界");
  }
  const materials = check.requirement.materialsRequired;
  return {
    realmStage: check.requirement.toStage,
    title: check.requirement.title,
    state: {
      ...input.state,
      breakthroughMaterials: Math.max(
        0,
        input.state.breakthroughMaterials - materials
      ),
    },
  };
}

export function normalizeRealmStage(value: unknown): RealmStage {
  const n = Math.floor(sanitizeNumber(value, 1));
  if (n < 1) return 1;
  if (n > 5) return 5;
  return n as RealmStage;
}

export function allRealmTitles(): string[] {
  return REALM_STAGES.map((r) => r.title);
}
