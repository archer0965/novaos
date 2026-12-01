#!/usr/bin/env node
/**
 * 重生短劇 · 2D 圖檔批次產生器
 * 產出 SVG（瀏覽器原生、Vercel 零依賴）到 public/images/game/
 *
 * 用法：node scripts/generate-game-images.mjs
 * 之後若要換成精細立繪：用同檔名覆蓋 .svg／.png 即可（元件會優先讀 GAME_ART 路徑）。
 */

import { mkdirSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const OUT = join(ROOT, "public/images/game");

function ensureDir(p) {
  mkdirSync(p, { recursive: true });
}

function write(rel, contents) {
  const full = join(OUT, rel);
  ensureDir(dirname(full));
  writeFileSync(full, contents, "utf8");
  return full;
}

function svgWrap(w, h, body, extras = "") {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" ${extras}>
${body}
</svg>
`;
}

/** 境界立繪（占位風格化角色剪影 + 稱號） */
function realmAvatar(stage, title, palette) {
  const { bg0, bg1, accent, glow } = palette;
  return svgWrap(
    512,
    768,
    `
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${bg0}"/>
      <stop offset="100%" stop-color="${bg1}"/>
    </linearGradient>
    <radialGradient id="halo" cx="50%" cy="28%" r="42%">
      <stop offset="0%" stop-color="${glow}" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="${glow}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="robe" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${accent}"/>
      <stop offset="100%" stop-color="#1a1028"/>
    </linearGradient>
  </defs>
  <rect width="512" height="768" rx="36" fill="url(#bg)"/>
  <ellipse cx="256" cy="220" rx="180" ry="160" fill="url(#halo)"/>
  <!-- body -->
  <path d="M160 700 C160 520 190 430 256 420 C322 430 352 520 352 700 Z" fill="url(#robe)" opacity="0.95"/>
  <!-- shoulders -->
  <ellipse cx="256" cy="430" rx="110" ry="36" fill="${accent}" opacity="0.55"/>
  <!-- head -->
  <circle cx="256" cy="300" r="72" fill="#f5e6d3"/>
  <circle cx="256" cy="300" r="76" fill="none" stroke="${accent}" stroke-width="4" opacity="0.5"/>
  <!-- hair -->
  <path d="M184 290 C190 220 230 190 256 188 C282 190 322 220 328 290 C300 250 270 248 256 248 C242 248 212 250 184 290 Z" fill="#1c1428"/>
  <!-- eyes -->
  <circle cx="232" cy="300" r="6" fill="#1c1428"/>
  <circle cx="280" cy="300" r="6" fill="#1c1428"/>
  <!-- badge -->
  <rect x="96" y="48" width="320" height="56" rx="16" fill="#00000088" stroke="${accent}" stroke-width="2"/>
  <text x="256" y="84" text-anchor="middle" font-family="system-ui,sans-serif" font-size="28" font-weight="700" fill="#ffe8a3">境界 ${stage}/5</text>
  <text x="256" y="660" text-anchor="middle" font-family="system-ui,sans-serif" font-size="36" font-weight="800" fill="#fff8e7">${title}</text>
  <text x="256" y="708" text-anchor="middle" font-family="system-ui,sans-serif" font-size="18" fill="#ffffff99">占位立繪 · 可替換 PNG</text>
`
  );
}

function iconBase(bg, stroke, body) {
  return svgWrap(
    128,
    128,
    `
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg}"/>
      <stop offset="100%" stop-color="#0b1020"/>
    </linearGradient>
  </defs>
  <rect width="128" height="128" rx="28" fill="url(#g)" stroke="${stroke}" stroke-width="3"/>
  ${body}
`
  );
}

function cardBg(c0, c1, accent) {
  return svgWrap(
    640,
    360,
    `
  <defs>
    <linearGradient id="c" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${c0}"/>
      <stop offset="100%" stop-color="${c1}"/>
    </linearGradient>
    <radialGradient id="spark" cx="80%" cy="20%" r="50%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="640" height="360" rx="28" fill="url(#c)"/>
  <rect width="640" height="360" rx="28" fill="url(#spark)"/>
  <path d="M0 280 C160 240 320 320 640 200 L640 360 L0 360 Z" fill="#00000033"/>
  <circle cx="520" cy="90" r="48" fill="${accent}" opacity="0.18"/>
  <circle cx="560" cy="120" r="22" fill="${accent}" opacity="0.25"/>
`
  );
}

function mainBackdrop() {
  return svgWrap(
    1280,
    720,
    `
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0a0f1f"/>
      <stop offset="55%" stop-color="#14102a"/>
      <stop offset="100%" stop-color="#1a0b18"/>
    </linearGradient>
    <radialGradient id="moon" cx="75%" cy="18%" r="30%">
      <stop offset="0%" stop-color="#ffe7a0" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#ffe7a0" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1280" height="720" fill="url(#sky)"/>
  <rect width="1280" height="720" fill="url(#moon)"/>
  ${Array.from({ length: 48 }, (_, i) => {
    const x = (i * 97) % 1280;
    const y = (i * 53) % 420;
    const r = 1 + (i % 3);
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity="${0.25 + (i % 5) * 0.1}"/>`;
  }).join("\n  ")}
  <path d="M0 520 C220 480 420 560 640 500 C860 440 1040 540 1280 480 L1280 720 L0 720 Z" fill="#08060f"/>
  <path d="M0 560 C300 520 500 600 760 540 C980 490 1120 580 1280 540 L1280 720 L0 720 Z" fill="#120a1c" opacity="0.9"/>
  <text x="640" y="80" text-anchor="middle" font-family="system-ui,sans-serif" font-size="28" fill="#ffe8a399" letter-spacing="6">NOVAOS · 重生短劇</text>
`
  );
}

function hudPanel() {
  return svgWrap(
    1200,
    280,
    `
  <defs>
    <linearGradient id="p" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#12182a"/>
      <stop offset="100%" stop-color="#1a1230"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="280" rx="32" fill="url(#p)" stroke="#f59e0b44" stroke-width="2"/>
  <circle cx="1080" cy="60" r="80" fill="#8b5cf633"/>
  <circle cx="80" cy="220" r="100" fill="#f59e0b22"/>
`
  );
}

const REALMS = [
  {
    stage: 1,
    title: "凡人社畜",
    file: "realm-1-fanren.svg",
    palette: {
      bg0: "#1a1528",
      bg1: "#0c101c",
      accent: "#f59e0b",
      glow: "#fbbf24",
    },
  },
  {
    stage: 2,
    title: "都市霸主",
    file: "realm-2-dushi.svg",
    palette: {
      bg0: "#152038",
      bg1: "#0a1220",
      accent: "#38bdf8",
      glow: "#7dd3fc",
    },
  },
  {
    stage: 3,
    title: "萬界尊者",
    file: "realm-3-wanjie.svg",
    palette: {
      bg0: "#1c1430",
      bg1: "#0d0a18",
      accent: "#a78bfa",
      glow: "#c4b5fd",
    },
  },
  {
    stage: 4,
    title: "諸天主宰",
    file: "realm-4-zhutian.svg",
    palette: {
      bg0: "#241018",
      bg1: "#10080e",
      accent: "#fb7185",
      glow: "#fda4af",
    },
  },
  {
    stage: 5,
    title: "無上神明",
    file: "realm-5-wushang.svg",
    palette: {
      bg0: "#1a1830",
      bg1: "#080812",
      accent: "#fde68a",
      glow: "#fff7c2",
    },
  },
];

const icons = {
  "icon-wealth.svg": iconBase(
    "#f59e0b",
    "#fcd34d",
    `<text x="64" y="78" text-anchor="middle" font-size="52" font-family="system-ui,sans-serif" font-weight="800" fill="#fff8e7">¥</text>`
  ),
  "icon-ghost.svg": iconBase(
    "#8b5cf6",
    "#c4b5fd",
    `<ellipse cx="64" cy="58" rx="28" ry="34" fill="#e9d5ff"/><circle cx="54" cy="54" r="4" fill="#2e1065"/><circle cx="74" cy="54" r="4" fill="#2e1065"/><path d="M48 72 Q64 84 80 72" stroke="#2e1065" stroke-width="3" fill="none"/>`
  ),
  "icon-beast.svg": iconBase(
    "#f43f5e",
    "#fda4af",
    `<circle cx="64" cy="56" r="30" fill="#ffe4e6"/><path d="M40 48 L34 28 L52 42 Z" fill="#fb7185"/><path d="M88 48 L94 28 L76 42 Z" fill="#fb7185"/><circle cx="54" cy="56" r="4" fill="#881337"/><circle cx="74" cy="56" r="4" fill="#881337"/>`
  ),
  "icon-total.svg": iconBase(
    "#0ea5e9",
    "#7dd3fc",
    `<path d="M40 80 L64 36 L88 80 Z" fill="#e0f2fe" stroke="#0369a1" stroke-width="3"/><circle cx="64" cy="66" r="8" fill="#0369a1"/>`
  ),
  "icon-prestige.svg": iconBase(
    "#eab308",
    "#fde047",
    `<path d="M64 28 L74 52 L100 56 L80 74 L86 100 L64 86 L42 100 L48 74 L28 56 L54 52 Z" fill="#fef9c3" stroke="#a16207" stroke-width="3"/>`
  ),
  "icon-month-card.svg": iconBase(
    "#22c55e",
    "#86efac",
    `<rect x="34" y="40" width="60" height="48" rx="8" fill="#dcfce7" stroke="#166534" stroke-width="3"/><text x="64" y="72" text-anchor="middle" font-size="22" font-weight="800" font-family="system-ui,sans-serif" fill="#166534">月</text>`
  ),
  "icon-shop.svg": iconBase(
    "#a855f7",
    "#d8b4fe",
    `<path d="M40 52 L48 88 H80 L88 52 Z" fill="#f3e8ff" stroke="#6b21a8" stroke-width="3"/><path d="M46 52 C46 40 82 40 82 52" stroke="#6b21a8" stroke-width="3" fill="none"/>`
  ),
  "icon-home.svg": iconBase(
    "#64748b",
    "#cbd5e1",
    `<path d="M64 34 L96 60 V92 H72 V74 H56 V92 H32 V60 Z" fill="#f8fafc" stroke="#334155" stroke-width="3"/>`
  ),
  "icon-reload.svg": iconBase(
    "#f59e0b",
    "#fcd34d",
    `<path d="M88 64 A24 24 0 1 1 76 42" stroke="#fff7ed" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M76 28 L76 48 L96 42 Z" fill="#fff7ed"/>`
  ),
  "icon-login.svg": iconBase(
    "#fbbf24",
    "#fde68a",
    `<rect x="40" y="36" width="36" height="56" rx="6" fill="#fffbeb" stroke="#92400e" stroke-width="3"/><path d="M70 64 H98" stroke="#92400e" stroke-width="6" stroke-linecap="round"/><path d="M88 52 L102 64 L88 76" fill="none" stroke="#92400e" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`
  ),
};

const files = [];

for (const r of REALMS) {
  files.push(
    write(`avatars/${r.file}`, realmAvatar(r.stage, r.title, r.palette))
  );
}

for (const [name, content] of Object.entries(icons)) {
  files.push(write(`icons/${name}`, content));
}

files.push(write("backgrounds/main.svg", mainBackdrop()));
files.push(write("backgrounds/hud-panel.svg", hudPanel()));
files.push(
  write(
    "backgrounds/card-wealth.svg",
    cardBg("#3b2a0a", "#1a1208", "#f59e0b")
  )
);
files.push(
  write(
    "backgrounds/card-ghost.svg",
    cardBg("#2a1850", "#120a24", "#a78bfa")
  )
);
files.push(
  write(
    "backgrounds/card-beast.svg",
    cardBg("#3a1020", "#16080e", "#fb7185")
  )
);
files.push(
  write(
    "backgrounds/card-total.svg",
    cardBg("#0c2a3a", "#071018", "#38bdf8")
  )
);

// README for artists
write(
  "README.md",
  `# 重生短劇 · public/images/game

由 \`scripts/generate-game-images.mjs\` 產生的 2D 占位圖（SVG）。

## 目錄

- \`avatars/\` 境界立繪（realm-1 … realm-5）
- \`icons/\` HUD／按鈕／數值圖示
- \`backgrounds/\` 主背景與卡片底圖

## 換成精細立繪

1. 準備 PNG／WebP（建議：立繪 512×768、圖示 128×128、背景 1280×720、卡片 640×360）
2. **檔名保持不變**，只改副檔名亦可——但請同步更新 \`src/components/rebirth-game/art/game-art.ts\` 的路徑。
3. 最省事：直接覆蓋同路徑的 \`.svg\` 為同名 \`.png\`，並把 \`game-art.ts\` 裡對應字串改成 \`.png\`。
4. 元件皆走 \`ArtSlot\`／\`GameArtImg\`，\`onError\` 會回退到內建圖示，部署不會破圖。

重跑產生器：

\`\`\`bash
node scripts/generate-game-images.mjs
\`\`\`
`
);

function listTree(dir, prefix = "") {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    const rel = `${prefix}${name}`;
    if (statSync(full).isDirectory()) {
      out.push(...listTree(full, `${rel}/`));
    } else {
      out.push(rel);
    }
  }
  return out;
}

console.log(`Generated ${files.length} files under public/images/game/`);
for (const rel of listTree(OUT)) {
  console.log(` - public/images/game/${rel}`);
}
