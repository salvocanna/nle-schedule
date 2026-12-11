// Static screenshots for the report (feel is in results-*.json, not here).
import { chromium } from "../../../../../frontend/node_modules/playwright-core/index.mjs";
import { mkdirSync } from "node:fs";
const CHROME = `${process.env.HOME}/Library/Caches/ms-playwright/chromium-1228/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const dir = new URL("./shots/", import.meta.url).pathname;
mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ executablePath: CHROME });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const [w, h, theme, mode] of [[320, 760, "light", "open"], [390, 844, "dark", "drag"], [844, 390, "light", "open"], [1000, 900, "dark", "open"], [390, 844, "light", "closed"], [390, 1300, "light", "preview"]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: w < 900 });
  const p = await ctx.newPage();
  await p.goto(`http://localhost:4782/index.html?now=0,10:00&theme=${theme}${w === 1000 ? "&w=760" : ""}`);
  await sleep(500);
  if (mode !== "closed") {
    await p.evaluate(() => __s2.card.shadowRoot.querySelectorAll(".head")[0].click());
    await sleep(900);
  }
  if (mode === "preview") {
    await p.evaluate(async () => {
      const c = __s2.card, sr = c.shadowRoot, w = (ms) => new Promise((r) => setTimeout(r, ms));
      const key = (k) => { const b = sr.querySelectorAll(".bub")[2]; b.focus(); b.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true })); };
      key("ArrowUp"); await w(100); key("ArrowUp"); await w(100); key("ArrowRight"); await w(100);
      [...sr.querySelectorAll(".bar button")].find((b) => b.textContent === "Preview").click();
      await w(900);
    });
  }
  if (mode === "drag") {
    const cdp = await ctx.newCDPSession(p);
    const bb = await p.evaluate(() => __s2.card.debugBubble(0, "2"));
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: bb.x, y: bb.y }] });
    await sleep(350);
    for (let i = 0; i < 30; i++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: bb.x, y: bb.y - i * 1.5 }] }); await sleep(16); }
    await sleep(300);
  }
  const box = await p.evaluate(() => { const r = __s2.card.getBoundingClientRect(); return { x: r.x, y: Math.max(0, r.y + scrollY), width: r.width, height: r.height }; });
  await p.screenshot({ path: `${dir}${w}x${h}-${theme}-${mode}.png`, clip: { ...box, x: Math.max(0, box.x - 4), width: box.width + 8 }, fullPage: true });
  await ctx.close();
}
await b.close();
console.log("ok");
