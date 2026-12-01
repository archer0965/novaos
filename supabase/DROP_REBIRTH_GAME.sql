-- =============================================================================
-- 重生短劇放置遊戲 — 正式環境清理腳本
-- 在 Supabase SQL Editor 執行；可重跑（IF EXISTS）
-- 對應已刪除的 migrations 041–044 / APPLY_REBIRTH_GAME.sql
-- =============================================================================

-- 視圖
DROP VIEW IF EXISTS public.game_leaderboard CASCADE;

-- 觸發器（表仍存在時先拆）
DROP TRIGGER IF EXISTS game_profiles_block_client_insert ON public.game_profiles;
DROP TRIGGER IF EXISTS game_profiles_server_authority ON public.game_profiles;
DROP TRIGGER IF EXISTS game_profiles_set_updated_at ON public.game_profiles;

-- RLS 政策
DROP POLICY IF EXISTS game_profiles_owner_select ON public.game_profiles;
DROP POLICY IF EXISTS game_profiles_owner_insert ON public.game_profiles;
DROP POLICY IF EXISTS game_profiles_owner_update ON public.game_profiles;
DROP POLICY IF EXISTS game_profiles_owner_delete ON public.game_profiles;
DROP POLICY IF EXISTS game_action_log_owner_select ON public.game_action_log;

-- 函式
DROP FUNCTION IF EXISTS public.game_daily_pack_eligible(uuid);
DROP FUNCTION IF EXISTS public.game_profiles_block_client_insert();
DROP FUNCTION IF EXISTS public.game_profiles_enforce_server_authority();
DROP FUNCTION IF EXISTS public.touch_game_profiles_updated_at();

-- 表（CASCADE 一併清索引與相依物件）
DROP TABLE IF EXISTS public.game_action_log CASCADE;
DROP TABLE IF EXISTS public.game_profiles CASCADE;
