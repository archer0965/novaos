/**
 * 將後端／Supabase 錯誤轉成可診斷的 code + 中文訊息。
 */

export type ClassifiedGameError = {
  code: string;
  message: string;
  detail?: string;
};

export function classifyGameError(error: unknown): ClassifiedGameError {
  const detail =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "未知錯誤";

  if (/Missing Supabase admin credentials/i.test(detail)) {
    return {
      code: "ADMIN_CREDS_MISSING",
      message:
        "伺服器缺少 SUPABASE_SERVICE_ROLE_KEY，無法建立／寫入 game_profiles",
      detail,
    };
  }
  if (
    /relation .*game_profiles.* does not exist|42P01/i.test(detail) ||
    /Could not find the table.*game_profiles/i.test(detail)
  ) {
    return {
      code: "DB_SCHEMA_MISSING",
      message:
        "資料表 game_profiles 尚未建立。請在 Supabase SQL Editor 執行 supabase/APPLY_REBIRTH_GAME.sql",
      detail,
    };
  }
  if (
    /relation .*profiles.* does not exist/i.test(detail) &&
    !/game_profiles/i.test(detail)
  ) {
    return {
      code: "HUB_PROFILE_MISSING",
      message: "母站 profiles 資料表異常，無法建立遊戲存檔外鍵",
      detail,
    };
  }
  if (/game_profiles insert is server-only|42501/i.test(detail)) {
    return {
      code: "DB_RLS_INSERT",
      message:
        "建立存檔被拒（INSERT 僅允許 service_role）。請確認 API 使用 SERVICE_ROLE_KEY",
      detail,
    };
  }
  if (/foreign key|23503/i.test(detail)) {
    return {
      code: "DB_FK",
      message: "外鍵失敗：user 或 profiles 列不存在，無法寫入 game_profiles",
      detail,
    };
  }
  if (/JWT|Invalid API key|service_role/i.test(detail)) {
    return {
      code: "ADMIN_AUTH",
      message: "Supabase 管理金鑰無效或過期",
      detail,
    };
  }

  return {
    code: "SERVER_ERROR",
    message: `遊戲動作失敗：${detail}`,
    detail,
  };
}

export function formatClientActionError(data: {
  error?: unknown;
  code?: unknown;
  detail?: unknown;
  message?: unknown;
}): string {
  const code = typeof data.code === "string" ? data.code : "";
  let error =
    typeof data.error === "string" && data.error
      ? data.error
      : typeof data.message === "string" && data.message
        ? data.message
        : "伺服器拒絕此動作";
  const detail =
    typeof data.detail === "string" && data.detail && data.detail !== error
      ? data.detail
      : "";

  // 舊版 API 只回「遊戲動作失敗」→ 強制附上 code／detail 方便除錯
  if (error === "遊戲動作失敗") {
    if (detail) error = `遊戲動作失敗：${detail}`;
    else if (code) error = `遊戲動作失敗 [${code}]`;
  }

  if (code && !error.includes(`[${code}]`)) {
    return detail && !error.includes(detail)
      ? `${error} [${code}]（${detail}）`
      : `${error} [${code}]`;
  }
  if (detail && !error.includes(detail)) return `${error}（${detail}）`;
  return error;
}
