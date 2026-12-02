-- =============================================================================
-- CalcBoom 算爆它 — 正式環境一鍵套用（可重跑）
-- 在 Supabase Dashboard → SQL Editor 貼上執行
-- 等同 migrations/045_calcboom.sql
-- =============================================================================

-- CalcBoom 算爆它：統一訂單 + 算帳紀錄 + 解鎖狀態
-- app_code 一律寫入 nova_orders，禁止模組自建金流表。

CREATE TABLE IF NOT EXISTS public.nova_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles (id) ON DELETE SET NULL,
  app_code TEXT NOT NULL,
  merchant_trade_no TEXT NOT NULL UNIQUE,
  amount INTEGER NOT NULL CHECK (amount >= 0),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'paid', 'failed', 'refunded')),
  sku TEXT,
  meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS nova_orders_user_id_idx
  ON public.nova_orders (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS nova_orders_app_code_idx
  ON public.nova_orders (app_code, status, created_at DESC);

COMMENT ON TABLE public.nova_orders IS
  'NovaOS 統一訂單表（綠界／匯款對賬）；模組以 app_code 區分';

CREATE TABLE IF NOT EXISTS public.calcboom_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  calculator_type TEXT NOT NULL
    CHECK (calculator_type IN ('shopping', 'sidehustle', 'subscription')),
  inputs JSONB NOT NULL DEFAULT '{}'::jsonb,
  outputs JSONB NOT NULL DEFAULT '{}'::jsonb,
  rating TEXT,
  is_unlocked BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS calcboom_records_user_id_idx
  ON public.calcboom_records (user_id, created_at DESC);

COMMENT ON TABLE public.calcboom_records IS
  'CalcBoom 算帳歷史（需登入；完整解鎖後可寫入）';

CREATE TABLE IF NOT EXISTS public.calcboom_unlocks (
  user_id UUID PRIMARY KEY REFERENCES public.profiles (id) ON DELETE CASCADE,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  merchant_trade_no TEXT,
  sku TEXT NOT NULL DEFAULT 'full_unlock',
  amount INTEGER NOT NULL DEFAULT 49
);

COMMENT ON TABLE public.calcboom_unlocks IS
  'CalcBoom NT$49 完整解鎖（終身）';

ALTER TABLE public.nova_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calcboom_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calcboom_unlocks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own nova_orders" ON public.nova_orders;
CREATE POLICY "Users read own nova_orders"
  ON public.nova_orders
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users read own calcboom_records" ON public.calcboom_records;
CREATE POLICY "Users read own calcboom_records"
  ON public.calcboom_records
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users insert own calcboom_records" ON public.calcboom_records;
CREATE POLICY "Users insert own calcboom_records"
  ON public.calcboom_records
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users read own calcboom_unlocks" ON public.calcboom_unlocks;
CREATE POLICY "Users read own calcboom_unlocks"
  ON public.calcboom_unlocks
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);
