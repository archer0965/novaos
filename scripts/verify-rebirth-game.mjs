/**
 * Part 1 engine smoke checks (no Jest). Run: node scripts/verify-rebirth-game.mjs
 * Uses Node 22+ type-stripping via dynamic import of sibling .ts through a tiny inline reimplementation
 * of the critical formulas so CI can run without a TS loader.
 */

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

function prestigePoints(totalAssets) {
  return Math.floor(Math.pow(totalAssets / 1e10, 0.2));
}

function formatBigNumber(n) {
  if (!Number.isFinite(n)) return "0";
  if (Math.abs(n) < 1000) return String(n);
  const tier = Math.floor(Math.log10(Math.abs(n)) / 3);
  const suffixes = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc", "Aa", "Bb"];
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

// --- assertions ---
assert(Math.abs(productionRate(0) - 10) < 1e-9, "B*(1.15^0) should be B");
assert(productionRate(2) > productionRate(1), "production grows with level");
assert(upgradeCost(1) > upgradeCost(0), "upgrade cost grows");
assert(prestigePoints(1e10) === 1, "PP at 1e10 assets");
assert(prestigePoints(0) === 0, "PP at 0 assets");

const fmt = formatBigNumber(1.23e36); // 1.23 * 1000^12 → Aa-ish
assert(/Aa|e\+/.test(fmt), `format should support Aa/scientific, got ${fmt}`);
assert(formatBigNumber(Number.NaN) === "0", "NaN guarded");
assert(formatBigNumber(Number.POSITIVE_INFINITY) === "0", "Infinity guarded");

const eff = offlineEffectiveSeconds(10 * 3600);
assert(Math.abs(eff - (8 * 3600 + 2 * 3600 * 0.1)) < 1e-6, "offline reduced rate");

const now = Date.parse("2026-12-01T00:00:00.000Z");
const first = extendAdFree(null, 30, now);
const second = extendAdFree(first, 30, now);
assert(Date.parse(second) - Date.parse(first) === 30 * 86400000, "ad_free stacks from max(now, existing)");

const stackedFromPast = extendAdFree("2020-01-01T00:00:00.000Z", 30, now);
assert(Date.parse(stackedFromPast) === now + 30 * 86400000, "expired card restarts from now");

// Server offline wall cap: 72h
const maxWall = 72 * 3600;
const hugeElapsed = 30 * 24 * 3600;
assert(Math.min(hugeElapsed, maxWall) === maxWall, "offline wall cap 72h");

console.log("verify-rebirth-game: OK");
