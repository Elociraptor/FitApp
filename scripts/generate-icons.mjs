import sharp from "sharp";
import { writeFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const assetsDir = path.join(__dirname, "../assets");

// ── Design tokens ─────────────────────────────────────────────────────────────
const BG        = "#141414";
const PLATE     = "#2D6A4F";
const BAR       = "#52B788";
const LIGHT     = "#B7E4C7";

// ── SVG: main icon (1024×1024) ────────────────────────────────────────────────
const iconSvg = `<svg width="1024" height="1024" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg">
  <!-- Background -->
  <rect width="1024" height="1024" rx="230" fill="${BG}"/>

  <!-- Dumbbell — horizontal, centered -->

  <!-- Left collar -->
  <rect x="168" y="368" width="88" height="288" rx="20" fill="${PLATE}"/>
  <!-- Left plate highlight -->
  <rect x="168" y="368" width="88" height="288" rx="20" fill="url(#lg1)"/>

  <!-- Left sleeve -->
  <rect x="256" y="428" width="64" height="168" rx="14" fill="${BAR}"/>

  <!-- Bar -->
  <rect x="320" y="472" width="384" height="80" rx="10" fill="${BAR}"/>
  <!-- Bar shine -->
  <rect x="320" y="472" width="384" height="28" rx="10" fill="${LIGHT}" opacity="0.18"/>

  <!-- Right sleeve -->
  <rect x="704" y="428" width="64" height="168" rx="14" fill="${BAR}"/>

  <!-- Right collar -->
  <rect x="768" y="368" width="88" height="288" rx="20" fill="${PLATE}"/>
  <!-- Right plate highlight -->
  <rect x="768" y="368" width="88" height="288" rx="20" fill="url(#lg2)"/>

  <!-- Subtle vignette ring -->
  <circle cx="512" cy="512" r="460" fill="none" stroke="${PLATE}" stroke-width="2" opacity="0.25"/>

  <defs>
    <linearGradient id="lg1" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${LIGHT}" stop-opacity="0.25"/>
      <stop offset="100%" stop-color="${LIGHT}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="lg2" x1="1" y1="0" x2="0" y2="0">
      <stop offset="0%" stop-color="${LIGHT}" stop-opacity="0.25"/>
      <stop offset="100%" stop-color="${LIGHT}" stop-opacity="0"/>
    </linearGradient>
  </defs>
</svg>`;

// ── SVG: foreground only (transparent bg, for Android adaptive) ───────────────
const fgSvg = `<svg width="1024" height="1024" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg">
  <rect x="168" y="368" width="88" height="288" rx="20" fill="${PLATE}"/>
  <rect x="168" y="368" width="88" height="288" rx="20" fill="url(#lg1)"/>
  <rect x="256" y="428" width="64" height="168" rx="14" fill="${BAR}"/>
  <rect x="320" y="472" width="384" height="80" rx="10" fill="${BAR}"/>
  <rect x="320" y="472" width="384" height="28" rx="10" fill="${LIGHT}" opacity="0.18"/>
  <rect x="704" y="428" width="64" height="168" rx="14" fill="${BAR}"/>
  <rect x="768" y="368" width="88" height="288" rx="20" fill="${PLATE}"/>
  <rect x="768" y="368" width="88" height="288" rx="20" fill="url(#lg2)"/>
  <defs>
    <linearGradient id="lg1" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${LIGHT}" stop-opacity="0.25"/>
      <stop offset="100%" stop-color="${LIGHT}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="lg2" x1="1" y1="0" x2="0" y2="0">
      <stop offset="0%" stop-color="${LIGHT}" stop-opacity="0.25"/>
      <stop offset="100%" stop-color="${LIGHT}" stop-opacity="0"/>
    </linearGradient>
  </defs>
</svg>`;

// ── SVG: monochrome for Android (white on transparent) ───────────────────────
const monoSvg = `<svg width="1024" height="1024" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg">
  <rect x="168" y="368" width="88" height="288" rx="20" fill="white"/>
  <rect x="256" y="428" width="64" height="168" rx="14" fill="white"/>
  <rect x="320" y="472" width="384" height="80" rx="10" fill="white"/>
  <rect x="704" y="428" width="64" height="168" rx="14" fill="white"/>
  <rect x="768" y="368" width="88" height="288" rx="20" fill="white"/>
</svg>`;

async function svgToPng(svgString, outputPath, size = 1024) {
  await sharp(Buffer.from(svgString))
    .resize(size, size)
    .png()
    .toFile(outputPath);
  console.log(`✓ ${outputPath}`);
}

// Background for adaptive icon
async function solidColor(hex, outputPath, size = 1024) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  await sharp({
    create: { width: size, height: size, channels: 3, background: { r, g, b } },
  }).png().toFile(outputPath);
  console.log(`✓ ${outputPath}`);
}

await svgToPng(iconSvg,  `${assetsDir}/icon.png`,                      1024);
await svgToPng(iconSvg,  `${assetsDir}/splash-icon.png`,               1024);
await svgToPng(iconSvg,  `${assetsDir}/favicon.png`,                    196);
await svgToPng(fgSvg,    `${assetsDir}/android-icon-foreground.png`,   1024);
await svgToPng(monoSvg,  `${assetsDir}/android-icon-monochrome.png`,   1024);
await solidColor(BG,     `${assetsDir}/android-icon-background.png`,   1024);

console.log("\nAll icons generated.");
