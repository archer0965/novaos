import { NextResponse } from "next/server";
import { z } from "zod";
import { runCalculator, type CalculatorKind } from "@/lib/calculators";
import {
  CALCBOOM_BASE_PATH,
  hasCalcboomUnlock,
  listCalcboomRecords,
  saveCalcboomRecord,
} from "@/lib/calcboom";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const saveSchema = z.object({
  calculator_type: z.enum(["shopping", "sidehustle", "subscription"]),
  inputs: z.record(z.string(), z.number()),
});

export async function GET() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "請先登入", code: "AUTH_REQUIRED" },
      { status: 401 }
    );
  }

  const unlocked = await hasCalcboomUnlock(user.id);
  if (!unlocked) {
    return NextResponse.json(
      {
        error: "完整解鎖後可儲存與查看歷史紀錄",
        code: "UNLOCK_REQUIRED",
        price: 49,
      },
      { status: 402 }
    );
  }

  const records = await listCalcboomRecords(user.id);
  return NextResponse.json({ records, unlocked: true });
}

export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      {
        error: "請先登入後再儲存紀錄",
        code: "AUTH_REQUIRED",
        loginPath: `/login?next=${encodeURIComponent(CALCBOOM_BASE_PATH)}`,
      },
      { status: 401 }
    );
  }

  const unlocked = await hasCalcboomUnlock(user.id);
  if (!unlocked) {
    return NextResponse.json(
      {
        error: "請先以 NT$49 完整解鎖後再儲存歷史",
        code: "UNLOCK_REQUIRED",
      },
      { status: 402 }
    );
  }

  const json = await request.json().catch(() => ({}));
  const parsed = saveSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "無效的算帳資料", code: "BAD_BODY" },
      { status: 400 }
    );
  }

  const kind = parsed.data.calculator_type as CalculatorKind;
  const outputs = runCalculator(kind, parsed.data.inputs);
  const record = await saveCalcboomRecord({
    userId: user.id,
    calculatorType: kind,
    inputs: parsed.data.inputs as never,
    outputs,
    isUnlocked: true,
  });

  if (!record) {
    return NextResponse.json(
      { error: "儲存失敗，請稍後再試", code: "SAVE_FAILED" },
      { status: 500 }
    );
  }

  return NextResponse.json({ record });
}
