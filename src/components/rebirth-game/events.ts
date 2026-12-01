import { formatBigNumber } from "@/lib/rebirth-game/bignum";
import { TRACK_LABELS, type TrackId } from "@/lib/rebirth-game/constants";

export type DramaEventKind =
  | "wealth"
  | "ghost"
  | "beast"
  | "boost"
  | "breakthrough"
  | "prestige"
  | "talent"
  | "trigger"
  | "system";

export type DramaEvent = {
  id: string;
  kind: DramaEventKind;
  title: string;
  body: string;
  at: number;
};

export type FloatNumber = {
  id: string;
  text: string;
  tone: "gold" | "cyan" | "rose" | "amber";
  x: number;
  y: number;
};

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}

const WEALTH_LINES = [
  "神豪打臉：一張黑卡拍桌，全場瞬間安靜。",
  "資產暴漲！對手訕訕退去，只剩羨慕與嫉妒。",
  "「這點錢？我當小費。」——全場社畜集體破防。",
];

const GHOST_LINES = [
  "御鬼鎮壓：陰風捲起，怨靈俯首稱臣。",
  "符紙一燃，邪祟盡退——你才是夜的主人。",
  "鬼差讓路：這條陰間路，已蓋上你的印。",
];

const BEAST_LINES = [
  "御獸降臨：巨影蔽空，萬獸匍匐。",
  "獸吼震碎夜色，對手連抬頭的資格都沒有。",
  "契約灼熱——神獸認主，戰場瞬間易主。",
];

export function createDramaEvent(
  kind: DramaEventKind,
  overrides?: Partial<Pick<DramaEvent, "title" | "body">>
): DramaEvent {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const at = Date.now();
  if (overrides?.title || overrides?.body) {
    return {
      id,
      kind,
      title: overrides.title || defaultTitle(kind),
      body: overrides.body || "",
      at,
    };
  }
  switch (kind) {
    case "wealth":
      return { id, kind, title: "神豪打臉", body: pick(WEALTH_LINES), at };
    case "ghost":
      return { id, kind, title: "御鬼鎮壓", body: pick(GHOST_LINES), at };
    case "beast":
      return { id, kind, title: "御獸降臨", body: pick(BEAST_LINES), at };
    case "boost":
      return {
        id,
        kind,
        title: "時間加速",
        body: "短劇快轉——收益洪流瞬間灌入。",
        at,
      };
    case "breakthrough":
      return {
        id,
        kind,
        title: "境界突破",
        body: "天劫散去，新稱號烙進命格。",
        at,
      };
    case "prestige":
      return {
        id,
        kind,
        title: "二次重生",
        body: "萬界重置，轉生點數化作永恆天賦。",
        at,
      };
    case "talent":
      return {
        id,
        kind,
        title: "天賦覺醒",
        body: "永久加成刻入靈魂，來世也帶得走。",
        at,
      };
    case "trigger":
      return {
        id,
        kind,
        title: "爆擊收割",
        body: pick([
          "你抬手一擊，對手劇本直接翻車。",
          "鏡頭特寫：打臉音效拉滿，彈幕刷爆。",
          "短劇高潮到來——全場只剩你的名字。",
        ]),
        at,
      };
    default:
      return { id, kind: "system", title: "系統", body: "進度已更新。", at };
  }
}

function defaultTitle(kind: DramaEventKind): string {
  const map: Record<DramaEventKind, string> = {
    wealth: "神豪打臉",
    ghost: "御鬼鎮壓",
    beast: "御獸降臨",
    boost: "時間加速",
    breakthrough: "境界突破",
    prestige: "二次重生",
    talent: "天賦覺醒",
    trigger: "爆擊收割",
    system: "系統",
  };
  return map[kind];
}

export function trackKind(track: TrackId): DramaEventKind {
  return track;
}

export function upgradeEvent(
  track: TrackId,
  level: number,
  cost: number
): DramaEvent {
  return createDramaEvent(trackKind(track), {
    title: `${TRACK_LABELS[track]}系統升級`,
    body: `Lv.${level} 完成。消耗 ${formatBigNumber(cost)}，對手開始慌了。`,
  });
}

export function floatTone(kind: DramaEventKind): FloatNumber["tone"] {
  if (kind === "wealth" || kind === "prestige") return "gold";
  if (kind === "ghost" || kind === "boost") return "cyan";
  if (kind === "beast" || kind === "breakthrough") return "rose";
  return "amber";
}
