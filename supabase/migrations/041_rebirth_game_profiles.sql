-- 重生短劇放置遊戲（NovaOS / rebirth_game）
-- game_profiles：掛機進度、轉生天賦、IAP 權益與排行榜分數

CREATE TABLE IF NOT EXISTS public.game_profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '',
  title text NOT NULL DEFAULT '凡人社畜',
  realm_stage integer NOT NULL DEFAULT 1
    CHECK (realm_stage >= 1 AND realm_stage <= 5),
  wealth_score numeric NOT NULL DEFAULT 0,
  ghost_score numeric NOT NULL DEFAULT 0,
  beast_score numeric NOT NULL DEFAULT 0,
  total_score numeric NOT NULL DEFAULT 0,
  prestige_count integer NOT NULL DEFAULT 0
    CHECK (prestige_count >= 0),
  prestige_points numeric NOT NULL DEFAULT 0
    CHECK (prestige_points >= 0),
  talent_levels jsonb NOT NULL DEFAULT '{"wealth":0,"ghost":0,"beast":0}'::jsonb,
  game_state jsonb NOT NULL DEFAULT '{}'::jsonb,
  ad_free_expires_at timestamptz,
  season_pass_active boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

COMMENT ON TABLE public.game_profiles IS
  '重生短劇放置遊戲存檔與排行榜（module=rebirth_game）';
COMMENT ON COLUMN public.game_profiles.user_id IS
  '關聯 auth.users.id；與母站登入同一帳號';
COMMENT ON COLUMN public.game_profiles.realm_stage IS
  '1=凡人社畜 2=都市霸主 3=萬界尊者 4=諸天主宰 5=無上神明';
COMMENT ON COLUMN public.game_profiles.talent_levels IS
  '神豪／御鬼／御獸三大轉生天賦等級 JSON';
COMMENT ON COLUMN public.game_profiles.game_state IS
  '各系等級、資產、上次結算、每日免費加速與每日限購包狀態';
COMMENT ON COLUMN public.game_profiles.ad_free_expires_at IS
  'NT$50 免廣告月卡到期時間（UTC）';
COMMENT ON COLUMN public.game_profiles.season_pass_active IS
  'NT$150 賽季通行證是否啟用';

CREATE INDEX IF NOT EXISTS game_profiles_wealth_score_desc_idx
  ON public.game_profiles (wealth_score DESC);

CREATE INDEX IF NOT EXISTS game_profiles_ghost_score_desc_idx
  ON public.game_profiles (ghost_score DESC);

CREATE INDEX IF NOT EXISTS game_profiles_beast_score_desc_idx
  ON public.game_profiles (beast_score DESC);

CREATE INDEX IF NOT EXISTS game_profiles_total_score_desc_idx
  ON public.game_profiles (total_score DESC);

CREATE INDEX IF NOT EXISTS game_profiles_realm_stage_idx
  ON public.game_profiles (realm_stage DESC, total_score DESC);

CREATE OR REPLACE FUNCTION public.touch_game_profiles_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS game_profiles_set_updated_at ON public.game_profiles;
CREATE TRIGGER game_profiles_set_updated_at
  BEFORE UPDATE ON public.game_profiles
  FOR EACH ROW
  EXECUTE PROCEDURE public.touch_game_profiles_updated_at();

ALTER TABLE public.game_profiles ENABLE ROW LEVEL SECURITY;

-- 本人完整讀寫（含 game_state／購買權益）
DROP POLICY IF EXISTS game_profiles_owner_select ON public.game_profiles;
CREATE POLICY game_profiles_owner_select ON public.game_profiles
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS game_profiles_owner_insert ON public.game_profiles;
CREATE POLICY game_profiles_owner_insert ON public.game_profiles
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS game_profiles_owner_update ON public.game_profiles;
CREATE POLICY game_profiles_owner_update ON public.game_profiles
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS game_profiles_owner_delete ON public.game_profiles;
CREATE POLICY game_profiles_owner_delete ON public.game_profiles
  FOR DELETE
  USING (auth.uid() = user_id);

-- 排行榜公開視圖：只暴露展示欄位，不含 game_state／購買狀態
CREATE OR REPLACE VIEW public.game_leaderboard
WITH (security_invoker = false)
AS
SELECT
  user_id,
  display_name,
  title,
  realm_stage,
  wealth_score,
  ghost_score,
  beast_score,
  total_score,
  prestige_count,
  updated_at
FROM public.game_profiles;

GRANT SELECT ON public.game_leaderboard TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.game_profiles TO authenticated;

-- 綠界冪等表沿用 ecpay_processed_trades（seller_id → profiles.id）；
-- 遊戲帳號與母站登入共用同一 auth.users／profiles。
