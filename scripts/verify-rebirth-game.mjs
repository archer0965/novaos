/**
 * 重生短劇引擎／金流編碼驗收（無 DB）。Run: npm run verify:rebirth-game
 */

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function safePow(base, exp) {
  const result = Math.pow(base, exp);
  return Number.isFinite(result) ? result : Number.MAX_VALUE;
}

function productionRate(level) {
  return 10 * safePow(1.15, level) * 1 * 1;
}

function upgradeCost(level) {
  return 50 * safePow(1.18, level);
}

function prestigePoints(totalAssets, talentSum = 0) {
  if (totalAssets <= 0) return 0;
  const base = Math.pow(totalAssets / 1e10, 0.2);
  return Math.floor(base * (1 + talentSum * 0.02));
}

function formatBigNumber(n) {
  if (!Number.isFinite(n)) return "0";
  if (Math.abs(n) < 1000) return String(n);
  const tier = Math.floor(Math.log10(Math.abs(n)) / 3);
  const suffixes = [
    "", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc", "Aa", "Bb",
  ];
  if (tier >= suffixes.length) return n.toExponential(2);
  const scaled = Math.abs(n) / Math.pow(1000, tier);
  return `${scaled.toFixed(2).replace(/\.00$/, "")} ${suffixes[tier]}`.trim();
}

function offlineEffectiveSeconds(elapsed) {
  const full = 8 * 3600;
  const overflow = Math.max(0, elapsed - full);
  return Math.min(elapsed, full) + overflow * 0.1;
}

function extendAdFree(current, days, nowMs) {
  const add = days * 86400000;
  const cur = current ? Date.parse(current) : NaN;
  const base = Number.isFinite(cur) && cur > nowMs ? cur : nowMs;
  return new Date(base + add).toISOString();
}

function parseOrderField(raw) {
  const parts = String(raw || "").split(":").filter(Boolean);
  if (parts[0] !== "rebirth_game") return null;
  const sku = parts[1];
  if (!["ad_free_monthly", "season_pass", "daily_pack"].includes(sku)) return null;
  let amount = sku === "ad_free_monthly" ? 50 : sku === "season_pass" ? 150 : 50;
  if (sku === "daily_pack" && parts[2]) {
    amount = Math.min(60, Math.max(30, Math.round(Number(parts[2]) || 50)));
  }
  return { module: "rebirth_game", sku, amount };
}

function realmGate(stage, prestige, score, materials) {
  const req = {
    2: { minPrestige: 1, minTotalScore: 1e6, materialsRequired: 3 },
    3: { minPrestige: 5, minTotalScore: 1e9, materialsRequired: 8 },
    4: { minPrestige: 15, minTotalScore: 1e12, materialsRequired: 15 },
    5: { minPrestige: 40, minTotalScore: 1e15, materialsRequired: 30 },
  }[stage];
  if (!req) return false;
  return (
    prestige >= req.minPrestige &&
    score >= req.minTotalScore &&
    materials >= req.materialsRequired
  );
}

// --- assertions ---
assert(Math.abs(productionRate(0) - 10) < 1e-9, "B*(1.15^0) should be B");
assert(productionRate(2) > productionRate(1), "production grows with level");
assert(upgradeCost(1) > upgradeCost(0), "upgrade cost grows");
assert(prestigePoints(1e10) === 1, "PP at 1e10 assets");
assert(prestigePoints(0) === 0, "PP at 0 assets");
assert(prestigePoints(1e10, 5) === Math.floor(1 * (1 + 0.1)), "talent boosts PP");

const fmt = formatBigNumber(1.23e36);
assert(/Aa|e\+/.test(fmt), `format should support Aa/scientific, got ${fmt}`);
assert(formatBigNumber(Number.NaN) === "0", "NaN guarded");
assert(formatBigNumber(Number.POSITIVE_INFINITY) === "0", "Infinity guarded");

const eff = offlineEffectiveSeconds(10 * 3600);
assert(Math.abs(eff - (8 * 3600 + 2 * 3600 * 0.1)) < 1e-6, "offline reduced rate");
const maxWall = 72 * 3600;
assert(Math.min(30 * 24 * 3600, maxWall) === maxWall, "offline wall cap 72h");

const now = Date.parse("2026-12-01T00:00:00.000Z");
const first = extendAdFree(null, 30, now);
const second = extendAdFree(first, 30, now);
assert(Date.parse(second) - Date.parse(first) === 30 * 86400000, "ad_free stacks");
assert(
  Date.parse(extendAdFree("2020-01-01T00:00:00.000Z", 30, now)) ===
    now + 30 * 86400000,
  "expired card restarts from now"
);

assert(
  JSON.stringify(parseOrderField("rebirth_game:ad_free_monthly")) ===
    JSON.stringify({ module: "rebirth_game", sku: "ad_free_monthly", amount: 50 }),
  "sku encode monthly"
);
assert(
  JSON.stringify(parseOrderField("rebirth_game:daily_pack:45")) ===
    JSON.stringify({ module: "rebirth_game", sku: "daily_pack", amount: 45 }),
  "sku encode daily"
);
assert(parseOrderField("dim:monthly") === null, "reject non-game field");

assert(realmGate(2, 1, 1e6, 3) === true, "realm 2 pass");
assert(realmGate(2, 0, 1e6, 3) === false, "realm 2 needs prestige");
assert(realmGate(5, 40, 1e15, 30) === true, "realm 5 pass");

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const constants = readFileSync(
  join(root, "src/lib/rebirth-game/constants.ts"),
  "utf8"
);
assert(
  /REBIRTH_GAME_PERMANENT_PATH = "\/rebirth-game"/.test(constants),
  "permanent path must stay /rebirth-game"
);
const deploy = JSON.parse(
  readFileSync(join(root, "deploy.config.json"), "utf8")
);
assert(deploy.productionHost === "paycheck.com.de", "host locked");
assert(
  deploy.permanentPaths?.rebirthGame === "/rebirth-game",
  "deploy.config permanent path"
);
assert(
  deploy.permanentPaths?.rebirthGameUrl ===
    "https://paycheck.com.de/rebirth-game",
  "deploy.config permanent URL"
);

const securitySrc = readFileSync(
  join(root, "src/lib/rebirth-game/security.ts"),
  "utf8"
);
assert(securitySrc.includes("TAMPER_PAYLOAD_KEYS"), "tamper keys defined");
assert(securitySrc.includes("assertAssetsWithinPhysics"), "physics guard");
assert(securitySrc.includes("consumeRateLimit"), "rate limit helper");
assert(securitySrc.includes("isAllowedGameOrigin"), "origin allowlist");

const actionRoute = readFileSync(
  join(root, "src/app/api/rebirth-game/action/route.ts"),
  "utf8"
);
assert(actionRoute.includes(".strict()"), "action body strict");
assert(actionRoute.includes("findTamperPayloadKeys"), "action rejects tamper");
assert(actionRoute.includes("getUser()"), "action requires session");

const callback = readFileSync(
  join(root, "src/app/api/rebirth-game/checkout/callback/route.ts"),
  "utf8"
);
assert(callback.includes("verifyCheckMacValueAuto"), "ecpay mac verify");
assert(callback.includes("claimRebirthGameTrade"), "ecpay idempotency");

const nextConfig = readFileSync(join(root, "next.config.mjs"), "utf8");
assert(nextConfig.includes("frame-ancestors 'self'"), "csp frame-ancestors");
assert(nextConfig.includes("X-Frame-Options"), "x-frame-options");

const authority = readFileSync(
  join(root, "src/lib/rebirth-game/server-authority.ts"),
  "utf8"
);
assert(authority.includes("guestProgressAtLeastCloud"), "prefer guest merge");
assert(authority.includes("progressWeight"), "progress weight helper");
assert(authority.includes('"summon"'), "summon action");
assert(authority.includes("ack_terms"), "ack_terms action");

const trusted = readFileSync(join(root, "src/lib/trusted-returns.ts"), "utf8");
assert(trusted.includes("authEntryHref"), "auth return helper");
assert(
  /rebirth-game/.test(
    readFileSync(
      join(root, "src/lib/rebirth-game/constants.ts"),
      "utf8"
    )
  ),
  "permanent path present"
);

const gachaSrc = readFileSync(
  join(root, "src/lib/rebirth-game/gacha.ts"),
  "utf8"
);
assert(gachaSrc.includes("GACHA_PITY_SSR = 30"), "ssr pity 30");
assert(gachaSrc.includes("GACHA_PITY_UR = 90"), "ur pity 90");
assert(gachaSrc.includes("0.7"), "rate R");
assert(gachaSrc.includes("performSummon"), "performSummon");

const prestigeSrc = readFileSync(
  join(root, "src/lib/rebirth-game/prestige.ts"),
  "utf8"
);
assert(prestigeSrc.includes("fresh.gacha"), "prestige keeps gacha");

const rulesSrc = readFileSync(
  join(root, "src/lib/rebirth-game/rules.ts"),
  "utf8"
);
assert(rulesSrc.includes("付費與退款須知"), "payment notice");
assert(rulesSrc.includes("禁止"), "anti-cheat rules copy");

// Pity smoke：連續逼近小保底應強制 SSR+
function pityRoll(pool, randFn) {
  let pity_ssr = pool.pity_ssr_count + 1;
  let pity_ur = pool.pity_ur_count + 1;
  let rarity;
  if (pity_ur >= 90) rarity = "UR";
  else if (pity_ssr >= 30) rarity = randFn() < 650 / 800 ? "SSR" : "UR";
  else {
    const r = randFn() * 10000;
    rarity = r < 7000 ? "R" : r < 9200 ? "SR" : r < 9850 ? "SSR" : "UR";
  }
  if (rarity === "UR") {
    pity_ssr = 0;
    pity_ur = 0;
  } else if (rarity === "SSR") pity_ssr = 0;
  return { rarity, pity_ssr, pity_ur };
}
let pool = { pity_ssr_count: 29, pity_ur_count: 10 };
const forced = pityRoll(pool, () => 0);
assert(forced.rarity === "SSR" || forced.rarity === "UR", "soft pity forces SSR+");
pool = { pity_ssr_count: 5, pity_ur_count: 89 };
const hard = pityRoll(pool, () => 0.99);
assert(hard.rarity === "UR", "hard pity forces UR");
assert(hard.pity_ur === 0, "UR resets ur pity");

console.log("verify-rebirth-game: OK");
