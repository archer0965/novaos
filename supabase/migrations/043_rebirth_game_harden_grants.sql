-- 重生短劇：關閉客戶端 INSERT/DELETE，避免略過 UPDATE trigger 灌入排行榜分數

REVOKE INSERT, DELETE ON public.game_profiles FROM authenticated, anon;
-- 本人仍可 SELECT；UPDATE 僅能改 display_name（由 042 trigger 強制）
GRANT SELECT, UPDATE ON public.game_profiles TO authenticated;

DROP POLICY IF EXISTS game_profiles_owner_insert ON public.game_profiles;
DROP POLICY IF EXISTS game_profiles_owner_delete ON public.game_profiles;

-- 雙重保險：即使 grant 被誤加回，也擋掉非 service_role 的 INSERT
CREATE OR REPLACE FUNCTION public.game_profiles_block_client_insert()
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
  IF jwt_role = 'service_role' THEN
    RETURN NEW;
  END IF;
  IF nullif(jwt_role, '') IS NULL AND auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'game_profiles insert is server-only'
    USING ERRCODE = '42501';
END;
$$;

DROP TRIGGER IF EXISTS game_profiles_block_client_insert ON public.game_profiles;
CREATE TRIGGER game_profiles_block_client_insert
  BEFORE INSERT ON public.game_profiles
  FOR EACH ROW
  EXECUTE PROCEDURE public.game_profiles_block_client_insert();

COMMENT ON FUNCTION public.game_profiles_block_client_insert() IS
  '禁止 authenticated/anon 直接 INSERT game_profiles；僅 service_role（NovaOS API）可建立存檔';
