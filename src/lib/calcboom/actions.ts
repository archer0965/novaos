import type { AnyCalcResult, CalculatorKind } from "@/lib/calculators";

/** 解鎖後顯示的完整行動清單（3 條可執行下一步） */
export function buildActionChecklist(
  kind: CalculatorKind,
  result: AnyCalcResult
): [string, string, string] {
  if (kind === "shopping" && result.kind === "shopping") {
    if (result.rating === "trap") {
      return [
        "先截圖官網／雙幣卡直購價，確認代購總成本是否真的比較低",
        "把壽命假設砍半重算一次；若變更糟就先加入願望清單觀察 7 天",
        "若已下訂，設定到貨後 24 小時內退貨／轉售決策點，避免沉沒成本",
      ];
    }
    if (result.rating === "good") {
      return [
        "鎖定目前方案後，再比一次運費合併／免運門檻是否能再降總成本",
        "把月均數字寫進預算表，避免分期「看起來很小」又追加週邊",
        "分享這次計算給一起湊單的人，統一用同一組假設再下單",
      ];
    }
    return [
      "要求賣家拆開手續費、運關、贈品明細，用真實數字重跑一次",
      "若走分期，把利息／帳管費加進總成本後再決定",
      "設定價格追蹤；沒降到你的心理總成本前先不要付款",
    ];
  }

  if (kind === "sidehustle" && result.kind === "sidehustle") {
    if (result.rating === "trap") {
      return [
        "暫停接新單 48 小時，先重算料工與隱形工時是否被低估",
        "把售價提高到至少覆蓋固定支出＋你可接受的時薪底線",
        "刪減不收費的客製／來回修改，或改成加價項目",
      ];
    }
    if (result.rating === "good") {
      return [
        "把每週可接單上限寫死，避免用加班換短期營業額",
        "預留壞帳／退貨 5–10% 再重算一次時薪",
        "把回本單量當 KPI，達標前不追加啟動設備支出",
      ];
    }
    return [
      "統計最近 10 筆真實備料＋私訊分鐘數，更新每週工時",
      "測試 +10% 售價一週，觀察成交率與真實時薪變化",
      "固定支出能砍就砍（軟體／倉儲／廣告），先求打平再求成長",
    ];
  }

  // subscription
  if (result.kind === "subscription") {
    if (result.rating === "trap") {
      return [
        "立刻關閉自動續扣，改成手動按需開通",
        "把取消日設在試用結束前 48 小時，並寫進日曆",
        "改用單次／免費替代方案一週，確認你是否真的需要會員",
      ];
    }
    if (result.rating === "good") {
      return [
        "維持目前用量節奏，每月複查一次單次成本是否仍低於替代價",
        "若有年繳優惠，確認你至少會用滿臨界次數再升級",
        "把年度總額編進固定支出，避免「好像沒感覺」的隱形漏財",
      ];
    }
    return [
      "本週刻意多用到臨界次數，測自己是否真辦得到",
      "比較月繳 vs 年繳，只在確定續用時才鎖年約",
      "設定用量低於臨界就自動提醒取消，避免默默續扣",
    ];
  }

  return [
    "用同一組假設再算一次，避免情緒下單",
    "把關鍵數字截圖存檔，之後對照實際結果",
    "不確定就先等一晚，明天用清醒的腦袋重看評級",
  ];
}
