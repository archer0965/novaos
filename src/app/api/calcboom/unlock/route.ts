import { NextResponse } from "next/server";
import { hasCalcboomUnlock } from "@/lib/calcboom";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ unlocked: false, authenticated: false });
  }

  const unlocked = await hasCalcboomUnlock(user.id);
  return NextResponse.json({
    unlocked,
    authenticated: true,
    userId: user.id,
  });
}
