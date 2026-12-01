-- 重生短劇：抽卡圖鑑／保底與條款確認存放於 game_profiles.game_state JSONB
-- 不新增欄位；以此 migration 作為 schema 契約文件，並確保既有 RLS 仍擋直寫分數。
--
-- game_state.gacha 結構：
-- {
--   "ghost": { "pity_ssr_count": 0, "pity_ur_count": 0, "owned": { "<unitId>": { "stars": 1, "copies": 0 } } },
--   "beast": { "pity_ssr_count": 0, "pity_ur_count": 0, "owned": { ... } }
-- }
-- game_state.authority.termsAckedAt: ISO timestamptz string（已確認規則／付費須知）
--
-- 排行榜：ghost_score / beast_score / total_score 由後端 scoresFromState
-- 計算為「系資產 + 圖鑑戰力」，仍僅 service_role 可寫入。

COMMENT ON COLUMN public.game_profiles.game_state IS
  'JSONB：進度、gacha{pity_ssr_count,pity_ur_count,owned}、authority{termsAckedAt,...}；轉生保留 gacha';

-- 確保一般使用者仍無法直寫分數（重申 042 權限）
REVOKE INSERT, UPDATE, DELETE ON public.game_profiles FROM anon;
-- authenticated 僅能 UPDATE display_name（由 trigger 強制）
