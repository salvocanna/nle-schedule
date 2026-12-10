import { chromium } from "../../../../../frontend/node_modules/playwright-core/index.mjs";
const dir = new URL(".", import.meta.url).pathname.replace(/\/$/, "");
const exe = process.env.HOME + "/Library/Caches/ms-playwright/chromium-1228/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const b = await chromium.launch({ executablePath: exe });
const jobs = [
  [280, 640, ["glance", "track", "sheet"]],
  [360, 780, ["glance", "track", "sheet", "full"]],
  [768, 1024, ["glance", "track", "week"]],
  [1280, 800, ["glance", "week"]],
];
for (const [w, h, states] of jobs) for (const s of states) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await p.goto(`file://${dir}/index.html?state=${s}`);
  await p.waitForTimeout(400);
  await p.screenshot({ path: `${dir}/shots/${s}-${w}.png`, fullPage: !["sheet","full"].includes(s) });
  await p.close();
}
await b.close();
