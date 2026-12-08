// Gera os ícones PNG do PWA a partir de public/favicon.svg (requer Playwright/Chromium).
// Uso: node scripts/make-icons.mjs
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
import { readFileSync, mkdirSync } from "node:fs";

const svg = readFileSync(new URL("../public/favicon.svg", import.meta.url), "utf8");
// Versão sem cantos arredondados para ícones "maskable" e Apple (o sistema aplica a máscara).
const square = svg.replace('rx="16"', 'rx="0"');
const jobs = [
  { file: "public/icons/icon-192.png", size: 192, svg, pad: 0 },
  { file: "public/icons/icon-512.png", size: 512, svg, pad: 0 },
  { file: "public/icons/icon-maskable-512.png", size: 512, svg: square, pad: 0.12 },
  { file: "public/apple-touch-icon.png", size: 180, svg: square, pad: 0.06 },
];
mkdirSync("public/icons", { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const j of jobs) {
  const inner = Math.round(j.size * (1 - j.pad * 2));
  await page.setViewportSize({ width: j.size, height: j.size });
  await page.setContent(`<html><body style="margin:0;background:${j.svg === svg ? "transparent" : "#9A5C65"};display:flex;align-items:center;justify-content:center;width:${j.size}px;height:${j.size}px">
    <img src="data:image/svg+xml;base64,${Buffer.from(j.svg).toString("base64")}" width="${inner}" height="${inner}"></body></html>`);
  await page.waitForLoadState("load");
  await page.screenshot({ path: j.file, omitBackground: j.pad === 0 && j.svg === svg, clip: { x: 0, y: 0, width: j.size, height: j.size } });
  console.log("ok", j.file);
}
await browser.close();
