-- 重生短劇：伺服器權威寫入防護 + 動作稽核
-- 登入玩家不可再透過 PostgREST 直接竄改分數／境界／分數欄位。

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
  FOR SELECT
  USING (auth.uid() = user_id);

-- 僅 service role（後端 API）可寫入稽核；authenticated 不可 INSERT
REVOKE INSERT, UPDATE, DELETE ON public.game_action_log FROM authenticated, anon;
GRANT SELECT ON public.game_action_log TO authenticated;

CREATE OR REPLACE FUNCTION public.game_profiles_enforce_server_authority()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  jwt_role text := coalesce(
    auth.jwt() ->> 'role',
    current_setting('request.jwt.claim.role', true),
    ''
  );
BEGIN
  -- service_role / 後端 admin client：允許完整更新
  IF jwt_role = 'service_role' THEN
    RETURN NEW;
  END IF;

  -- 無 JWT（本地維運／migration）放行
  IF nullif(jwt_role, '') IS NULL AND auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  -- 一般登入使用者：只允許改 display_name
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
  -- display_name / updated_at 可由本人更新（updated_at 仍由既有 trigger 維護）
  NEW.display_name := coalesce(nullif(trim(NEW.display_name), ''), OLD.display_name);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS game_profiles_server_authority ON public.game_profiles;
CREATE TRIGGER game_profiles_server_authority
  BEFORE UPDATE ON public.game_profiles
  FOR EACH ROW
  EXECUTE PROCEDURE public.game_profiles_enforce_server_authority();

COMMENT ON FUNCTION public.game_profiles_enforce_server_authority() IS
  '阻擋 authenticated 直接竄改 game_profiles 數值／排行榜欄位；僅 service_role 可完整寫入';

-- 可選 RPC：回傳每日限購包是否仍可購買（以伺服器台北日為準）
CREATE OR REPLACE FUNCTION public.game_daily_pack_eligible(p_user_id uuid DEFAULT auth.uid())
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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

  SELECT game_state INTO gs
  FROM public.game_profiles
  WHERE user_id = p_user_id;

  IF gs IS NULL THEN
    RETURN jsonb_build_object(
      'ok', true,
      'purchases', 0,
      'limit', limit_n,
      'resetDate', today
    );
  END IF;

  reset_day := coalesce(gs ->> 'dailyPackResetDate', '');
  purchases := coalesce((gs ->> 'dailyPackPurchases')::int, 0);
  IF reset_day IS DISTINCT FROM today THEN
    purchases := 0;
  END IF;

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
