-- =============================================================================
-- 重生短劇放置遊戲 — 正式環境一次套用腳本（彙整 041 + 042 + 043）
-- 在 Supabase SQL Editor 執行；可重跑（IF NOT EXISTS / DROP POLICY IF EXISTS）
-- =============================================================================

-- >>> 041 game_profiles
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
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS game_profiles_set_updated_at ON public.game_profiles;
CREATE TRIGGER game_profiles_set_updated_at
  BEFORE UPDATE ON public.game_profiles
  FOR EACH ROW EXECUTE PROCEDURE public.touch_game_profiles_updated_at();

ALTER TABLE public.game_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS game_profiles_owner_select ON public.game_profiles;
CREATE POLICY game_profiles_owner_select ON public.game_profiles
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS game_profiles_owner_update ON public.game_profiles;
CREATE POLICY game_profiles_owner_update ON public.game_profiles
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE VIEW public.game_leaderboard
WITH (security_invoker = false)
AS
SELECT
  user_id, display_name, title, realm_stage,
  wealth_score, ghost_score, beast_score, total_score,
  prestige_count, updated_at
FROM public.game_profiles;

GRANT SELECT ON public.game_leaderboard TO anon, authenticated;
GRANT SELECT, UPDATE ON public.game_profiles TO authenticated;

-- >>> 042 server authority + audit
CREATE TABLE IF NOT EXISTS public.game_action_log (
  id bigserial PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  action text NOT NULL,
  meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);
CREATE INDEX IF NOT EXISTS game_action_log_user_created_idx
  ON public.game_action_log (user_id, created_at DESC);
ALTER TABLE public.game_action_log ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS game_action_log_owner_select ON public.game_action_log;
CREATE POLICY game_action_log_owner_select ON public.game_action_log
  FOR SELECT USING (auth.uid() = user_id);
REVOKE INSERT, UPDATE, DELETE ON public.game_action_log FROM authenticated, anon;
GRANT SELECT ON public.game_action_log TO authenticated;

CREATE OR REPLACE FUNCTION public.game_profiles_enforce_server_authority()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  jwt_role text := coalesce(
    auth.jwt() ->> 'role',
    current_setting('request.jwt.claim.role', true),
    ''
  );
BEGIN
  IF jwt_role = 'service_role' THEN RETURN NEW; END IF;
  IF nullif(jwt_role, '') IS NULL AND auth.uid() IS NULL THEN RETURN NEW; END IF;
  NEW.user_id := OLD.user_id;
  NEW.title := OLD.title;
  NEW.realm_stage := OLD.realm_stage;
  NEW.wealth_score := OLD.wealth_score;
  NEW.ghost_score := OLD.ghost_score;
  NEW.beast_score := OLD.beast_score;
  NEW.total_score := OLD.total_score;
  NEW.prestige_count := OLD.prestige_count;
  NEW.prestige_points := OLD.prestige_points;
  NEW.talent_levels := OLD.talent_levels;
  NEW.game_state := OLD.game_state;
  NEW.ad_free_expires_at := OLD.ad_free_expires_at;
  NEW.season_pass_active := OLD.season_pass_active;
  NEW.created_at := OLD.created_at;
  NEW.display_name := coalesce(nullif(trim(NEW.display_name), ''), OLD.display_name);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS game_profiles_server_authority ON public.game_profiles;
CREATE TRIGGER game_profiles_server_authority
  BEFORE UPDATE ON public.game_profiles
  FOR EACH ROW EXECUTE PROCEDURE public.game_profiles_enforce_server_authority();

CREATE OR REPLACE FUNCTION public.game_daily_pack_eligible(p_user_id uuid DEFAULT auth.uid())
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  gs jsonb;
  purchases int := 0;
  reset_day text;
  today text := to_char(timezone('Asia/Taipei', now()), 'YYYY-MM-DD');
  limit_n int := 1;
BEGIN
  IF p_user_id IS NULL OR p_user_id <> auth.uid() THEN
    RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501';
  END IF;
  SELECT game_state INTO gs FROM public.game_profiles WHERE user_id = p_user_id;
  IF gs IS NULL THEN
    RETURN jsonb_build_object('ok', true, 'purchases', 0, 'limit', limit_n, 'resetDate', today);
  END IF;
  reset_day := coalesce(gs ->> 'dailyPackResetDate', '');
  purchases := coalesce((gs ->> 'dailyPackPurchases')::int, 0);
  IF reset_day IS DISTINCT FROM today THEN purchases := 0; END IF;
  RETURN jsonb_build_object(
    'ok', purchases < limit_n,
    'purchases', purchases,
    'limit', limit_n,
    'resetDate', today
  );
END;
$$;
REVOKE ALL ON FUNCTION public.game_daily_pack_eligible(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.game_daily_pack_eligible(uuid) TO authenticated;

-- >>> 043 harden grants
REVOKE INSERT, DELETE ON public.game_profiles FROM authenticated, anon;
GRANT SELECT, UPDATE ON public.game_profiles TO authenticated;
DROP POLICY IF EXISTS game_profiles_owner_insert ON public.game_profiles;
DROP POLICY IF EXISTS game_profiles_owner_delete ON public.game_profiles;

CREATE OR REPLACE FUNCTION public.game_profiles_block_client_insert()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  jwt_role text := coalesce(
    auth.jwt() ->> 'role',
    current_setting('request.jwt.claim.role', true),
    ''
  );
BEGIN
  IF jwt_role = 'service_role' THEN RETURN NEW; END IF;
  IF nullif(jwt_role, '') IS NULL AND auth.uid() IS NULL THEN RETURN NEW; END IF;
  RAISE EXCEPTION 'game_profiles insert is server-only' USING ERRCODE = '42501';
END;
$$;

DROP TRIGGER IF EXISTS game_profiles_block_client_insert ON public.game_profiles;
CREATE TRIGGER game_profiles_block_client_insert
  BEFORE INSERT ON public.game_profiles
  FOR EACH ROW EXECUTE PROCEDURE public.game_profiles_block_client_insert();

-- >>> 044 gacha / terms contract (JSONB in game_state)
COMMENT ON COLUMN public.game_profiles.game_state IS
  'JSONB：進度、gacha{pity_ssr_count,pity_ur_count,owned}、authority{termsAckedAt,...}；轉生保留 gacha';
REVOKE INSERT, UPDATE, DELETE ON public.game_profiles FROM anon;
