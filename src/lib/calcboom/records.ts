import { createAdminClient } from "@/lib/supabase/admin";
import type { AnyCalcInput, AnyCalcResult, CalculatorKind } from "@/lib/calculators";

export type CalcboomRecordRow = {
  id: string;
  user_id: string;
  calculator_type: CalculatorKind;
  inputs: AnyCalcInput;
  outputs: AnyCalcResult;
  rating: string;
  is_unlocked: boolean;
  created_at: string;
};

export async function saveCalcboomRecord(input: {
  userId: string;
  calculatorType: CalculatorKind;
  inputs: AnyCalcInput;
  outputs: AnyCalcResult;
  isUnlocked: boolean;
}): Promise<CalcboomRecordRow | null> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("calcboom_records")
    .insert({
      user_id: input.userId,
      calculator_type: input.calculatorType,
      inputs: input.inputs,
      outputs: input.outputs,
      rating: input.outputs.rating,
      is_unlocked: input.isUnlocked,
    })
    .select("*")
    .single();

  if (error) {
    console.warn("[calcboom] save record failed", error.message);
    return null;
  }
  return data as CalcboomRecordRow;
}

export async function listCalcboomRecords(
  userId: string,
  limit = 20
): Promise<CalcboomRecordRow[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("calcboom_records")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.warn("[calcboom] list records failed", error.message);
    return [];
  }
  return (data || []) as CalcboomRecordRow[];
}
