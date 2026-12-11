// Static screenshots at several card widths and both themes (for layout review only).
//   node measure/shots.mjs   → results/shots/*.png
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("../../../../../frontend/node_modules/playwright-core");
const CHROME = `${process.env.HOME}/Library/Caches/ms-playwright/chromium-1228/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const out = new URL("../results/shots/", import.meta.url).pathname;
const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const cases = [
  { name: "300-light", vw: 340, vh: 760, w: 300, theme: "light" },
  { name: "390-dark", vw: 390, vh: 844, w: 1000, theme: "dark" },
  { name: "landscape-844-light", vw: 844, vh: 390, w: 560, theme: "light" },
  { name: "desktop-900-dark", vw: 1200, vh: 900, w: 900, theme: "dark" },
];
for (const c of cases) {
  const page = await browser.newPage({ viewport: { width: c.vw, height: c.vh }, deviceScaleFactor: 2 });
  await page.goto(`http://127.0.0.1:8731/index.html?w=${c.w}&now=1:07:10&theme=${c.theme}&controls=0`);
  await page.waitForTimeout(300);
  const el = page.locator("mock-hui-view");
  const shot = async (s) => { await page.waitForTimeout(900); await el.screenshot({ path: `${out}${c.name}-${s}.png` }); };
  await shot("week");
  await page.evaluate(() => window.card.openDay(1));
  await shot("day");
  await page.evaluate(() => { const c = window.card; c.select(c.work[1][3].uid); });
  await shot("selected");
  await page.evaluate(() => { const c = window.card; c.nudge("temp", 1); c.nudge("temp", 1); c.nudge("time", 1); });
  await shot("edited");
  await page.evaluate(() => window.card.openSheet(true));
  await shot("preview");
  await page.close();
}
await browser.close();
