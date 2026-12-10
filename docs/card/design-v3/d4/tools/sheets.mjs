// Tiles each frame sequence in ../frames into one contact sheet (frames/<name>-sheet.png).
import { createRequire } from "module";
import { readdirSync, readFileSync } from "fs";
const require = createRequire(import.meta.url);
const { chromium } = require("../../../../../frontend/node_modules/playwright-core");
const exe = process.env.HOME + "/Library/Caches/ms-playwright/chromium-1228/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const F = new URL("../frames/", import.meta.url).pathname;
const b = await chromium.launch({ executablePath: exe });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
const groups = {};
for (const f of readdirSync(F)) { const m = /^(\w+)-(\d\d)\.png$/.exec(f); if (m) (groups[m[1]] ??= []).push(f); }
for (const [g, files] of Object.entries(groups)) {
  files.sort();
  const imgs = files.map((f, i) => `<figure><img src="data:image/png;base64,${readFileSync(F + f).toString("base64")}"><figcaption>${i}</figcaption></figure>`).join("");
  await p.setContent(`<style>body{margin:0;background:#888;font:12px sans-serif}div{display:flex;flex-wrap:wrap;gap:6px;padding:6px;width:1588px}figure{margin:0;width:190px}img{width:190px;display:block}figcaption{color:#fff}</style><div>${imgs}</div>`);
  await p.waitForTimeout(200);
  await (await p.$("div")).screenshot({ path: `${F}${g}-sheet.png` });
}
await b.close();
