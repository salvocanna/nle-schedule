// Screenshots of the prototype in the heat grip, light and dark, 320 and 375 px wide.
import { createRequire } from "node:module";
import { join } from "node:path";
import { homedir } from "node:os";
const here = import.meta.dirname;
const { chromium } = createRequire(join(here, "../../../../frontend/package.json"))("playwright-core");
const browser = await chromium.launch({ executablePath: join(homedir(), "Library/Caches/ms-playwright/chromium-1228/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing") });
for (const [w, scheme] of [[375, "light"], [320, "dark"]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 330 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, colorScheme: scheme, timezoneId: "Europe/London" });
  const page = await ctx.newPage();
  await page.clock.install({ time: new Date("2026-12-08T10:40:00Z") });
  await page.goto("file://" + join(here, "index.html"));
  await page.waitForFunction(() => window.__card?.rg && window.__card.edit);
  const b = await page.evaluate(() => { const r = window.__card.shadowRoot.querySelector(".dial").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  const cdp = await ctx.newCDPSession(page);
  const t = (type, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: b.x, y, id: 1 }] });
  await t("touchStart", b.y); await page.waitForTimeout(420);
  for (let i = 1; i <= 40; i++) { await t("touchMove", b.y - i); await page.waitForTimeout(16); }
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(here, `shot-heat-${w}-${scheme}.png`) });
  await t("touchEnd"); await page.waitForTimeout(300);
  await page.screenshot({ path: join(here, `shot-after-${w}-${scheme}.png`) });
  await ctx.close();
}
await browser.close();
