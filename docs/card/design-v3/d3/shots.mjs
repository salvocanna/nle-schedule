// node shots.mjs  ->  shots/*.png. Drives the prototype with Playwright: touch (CDP touch events,
// slow finger drags), mouse + keyboard, dark theme, reduced motion, and several card widths.
import { chromium } from "../../../../frontend/node_modules/playwright-core/index.mjs";
import { serve } from "./serve.mjs";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const OUT = here + "shots/";
mkdirSync(OUT, { recursive: true });
const PORT = 8735;
const srv = await serve(PORT);
const browser = await chromium.launch({
  executablePath: process.env.HOME + "/Library/Caches/ms-playwright/chromium-1228/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
});
const errors = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function page(opts, query = "") {
  const ctx = await browser.newContext({ deviceScaleFactor: 2, ...opts });
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => errors.push(e.message));
  pg.on("console", (m) => m.type() === "error" && !m.text().includes("404") && errors.push(m.text()));
  await pg.goto(`http://127.0.0.1:${PORT}/proto/index.html?${query}`);
  await pg.waitForFunction(() => document.querySelector("rising-ribbons-card")?.shadowRoot?.querySelector(".row"));
  await sleep(300);
  const cdp = opts.hasTouch ? await ctx.newCDPSession(pg) : null;
  return { pg, ctx, cdp };
}
const card = (pg) => pg.locator("rising-ribbons-card");
const shot = (pg, name) => card(pg).screenshot({ path: OUT + name + ".png" });
async function rect(pg, sel) {
  return pg.evaluate((sel) => {
    const el = document.querySelector("rising-ribbons-card").shadowRoot.querySelector(sel);
    if (!el) throw new Error("missing " + sel);
    const r = el.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height, left: r.left, top: r.top };
  }, sel);
}
const tp = (x, y) => [{ x, y, radiusX: 12, radiusY: 12, force: 1, id: 1 }];
async function touchDrag(cdp, from, to, { steps = 30, dwell = 40, frames, pg, every = 5 } = {}) {
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: tp(from.x, from.y) });
  await sleep(120);
  for (let i = 1; i <= steps; i++) {
    const x = from.x + ((to.x - from.x) * i) / steps,
      y = from.y + ((to.y - from.y) * i) / steps;
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: tp(x, y) });
    await sleep(dwell);
    if (frames && i % every === 0) frames.push(await pg.screenshot());
  }
  await sleep(150);
  if (frames) frames.push(await pg.screenshot());
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}
async function tap(cdp, p) {
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: tp(p.x, p.y) });
  await sleep(60);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}
async function sequence(pg, n, gap) {
  const f = [];
  // Page screenshots with a fixed clip: element screenshots wait for layout to settle, which hides motion.
  const r = await card(pg).boundingBox();
  const vp = pg.viewportSize();
  const clip = { x: r.x, y: Math.max(0, r.y), width: r.width, height: Math.min(vp.height - Math.max(0, r.y), 1100) };
  for (let i = 0; i < n; i++) {
    f.push(await pg.screenshot({ clip }));
    await sleep(gap);
  }
  return f;
}
/** Lay frames side by side into one strip image. */
async function strip(name, frames, label = "") {
  const ctx = await browser.newContext({ viewport: { width: 400, height: 400 }, deviceScaleFactor: 1 });
  const pg = await ctx.newPage();
  const imgs = frames.map((b) => `data:image/png;base64,${b.toString("base64")}`);
  await pg.setContent(`<body style="margin:0;background:#888;font:12px sans-serif"><div id=s style="display:flex;gap:6px;padding:6px;width:max-content;align-items:flex-start">${imgs
    .map((src, i) => `<figure style="margin:0"><img src="${src}" style="width:260px;display:block"><figcaption style="color:#fff">${label} ${i + 1}</figcaption></figure>`)
    .join("")}</div></body>`);
  await pg.waitForTimeout(100);
  await pg.locator("#s").screenshot({ path: OUT + name + ".png" });
  await ctx.close();
}

// ---------- A. phone, light, touch ----------
{
  const { pg, ctx, cdp } = await page({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, "theme=light&slow=5");
  await shot(pg, "a01-phone-week");
  await tap(cdp, await rect(pg, ".row:nth-child(1) .day"));
  await strip("a02-strip-expand", await sequence(pg, 8, 160), "open");
  await sleep(1200);
  await shot(pg, "a03-phone-monday-open");
  // slow vertical drag on the 17:00 bubble (key 3): three detents up
  const b = await rect(pg, '.row.open .bub[data-key="3"]');
  const fr = [];
  await touchDrag(cdp, b, { x: b.x + 3, y: b.y - 72 }, { steps: 36, dwell: 50, frames: fr, pg, every: 9 });
  await strip("a04-strip-temp-drag", fr, "drag ↑");
  await sleep(1500);
  await shot(pg, "a05-after-temp-drag");
  // horizontal drag on 06:30 (key 0): the lens zooms the time axis under the finger
  const b0 = await rect(pg, '.row.open .bub[data-key="0"]');
  const fr2 = [];
  await touchDrag(cdp, b0, { x: b0.x - 60, y: b0.y + 2 }, { steps: 40, dwell: 60, frames: fr2, pg, every: 8 });
  await strip("a06-strip-time-drag-lens", fr2, "drag ←");
  await sleep(2000);
  // tap a bubble -> pod spawns under the chart
  await tap(cdp, await rect(pg, '.row.open .bub[data-key="4"]'));
  await strip("a07-strip-pod-spawn", await sequence(pg, 6, 160), "tap");
  await sleep(1500);
  await shot(pg, "a08-pod");
  await tap(cdp, await rect(pg, ".pod .btns .icon:last-child"));
  await sleep(1500);
  // tap empty space -> ghost "+" and add
  const plot = await rect(pg, ".row.open .plot");
  await tap(cdp, { x: plot.left + plot.w * 0.42, y: plot.top + plot.h * 0.85 });
  await sleep(1800);
  await shot(pg, "a09a-crowded-tap-magnifies"); // 08:30 and 12:00 are 19 px apart: first tap zooms
  await tap(cdp, { x: plot.left + plot.w * 0.42, y: plot.top + plot.h * 0.85 });
  await sleep(1800);
  await shot(pg, "a09-ghost-add");
  await tap(cdp, await rect(pg, ".pod .primary"));
  await sleep(1800);
  await tap(cdp, await rect(pg, ".pod .btns .icon:last-child"));
  await sleep(1500);
  await shot(pg, "a10-after-add");
  await tap(cdp, await rect(pg, ".tray .primary"));
  await sleep(2500);
  await pg.screenshot({ path: OUT + "a11-tray-preview.png" });
  await ctx.close();
}

// ---------- B. phone, dark, override, Saturday clash ----------
{
  const { pg, ctx, cdp } = await page({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, colorScheme: "dark" }, "theme=auto&override=1&now=5:13");
  await shot(pg, "b01-dark-week-override");
  await tap(cdp, await rect(pg, ".row:nth-child(6) .day"));
  await sleep(900);
  await shot(pg, "b02-dark-saturday");
  await tap(cdp, await rect(pg, '.row.open .bub[data-key="1"]'));
  await sleep(900);
  await shot(pg, "b03-dark-clash-pod");
  await ctx.close();
}

// ---------- C. reduced motion ----------
{
  const { pg, ctx, cdp } = await page({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: "reduce" }, "theme=light&slow=5");
  await tap(cdp, await rect(pg, ".row:nth-child(3) .day"));
  await strip("c01-strip-reduced-motion-open", await sequence(pg, 4, 120), "reduced");
  const b = await rect(pg, '.row.open .bub[data-key="3"]');
  await touchDrag(cdp, b, { x: b.x, y: b.y - 50 }, { steps: 20 });
  await sleep(200);
  await shot(pg, "c02-reduced-after-drag");
  await ctx.close();
}

// ---------- D. desktop, mouse + keyboard ----------
{
  const { pg, ctx } = await page({ viewport: { width: 1280, height: 900 } }, "theme=light&col=620px");
  await shot(pg, "d01-desktop-week");
  await pg.keyboard.press("Tab");
  await pg.keyboard.press("Tab");
  await pg.keyboard.press("Enter"); // open Tuesday
  await sleep(700);
  await pg.keyboard.press("Tab"); // first bubble
  await pg.keyboard.press("ArrowUp");
  await pg.keyboard.press("ArrowUp");
  await pg.keyboard.press("ArrowRight");
  await sleep(500);
  await shot(pg, "d02-desktop-keyboard");
  await pg.keyboard.press("Enter");
  await sleep(600);
  await shot(pg, "d03-desktop-pod-focus");
  // mouse drag on 17:00 Tuesday
  const b = await rect(pg, '.row.open .bub[data-key="5"]');
  await pg.mouse.move(b.x, b.y);
  await pg.mouse.down();
  for (let i = 1; i <= 20; i++) await pg.mouse.move(b.x + i * 3, b.y);
  await sleep(300);
  await shot(pg, "d04-desktop-mouse-time-drag");
  await pg.mouse.up();
  const live = await pg.evaluate(() => document.querySelector("rising-ribbons-card").shadowRoot.querySelector(".sr").textContent);
  console.log("live region:", live);
  await ctx.close();
}

// ---------- E. narrow card (320 phone), crowded tap -> lens ----------
{
  const { pg, ctx, cdp } = await page({ viewport: { width: 320, height: 700 }, hasTouch: true, isMobile: true }, "theme=light");
  await tap(cdp, await rect(pg, ".row:nth-child(2) .day"));
  await sleep(900);
  await shot(pg, "e01-narrow-tuesday");
  const b = await rect(pg, '.row.open .bub[data-key="3"]'); // 13:30 next to 12:00 and 15:15
  await tap(cdp, b);
  await sleep(1000);
  await shot(pg, "e02-narrow-crowd-lens");
  await tap(cdp, await rect(pg, '.row.open .bub[data-key="3"]'));
  await sleep(1000);
  await shot(pg, "e03-narrow-pod");
  await ctx.close();
}

// ---------- F. wall tablet, dark, wide card ----------
{
  const { pg, ctx, cdp } = await page({ viewport: { width: 1024, height: 768 }, hasTouch: true, colorScheme: "dark" }, "theme=dark&now=3:18.5");
  await tap(cdp, await rect(pg, ".row:nth-child(4) .day"));
  await sleep(900);
  await pg.locator("rising-ribbons-card").screenshot({ path: OUT + "f01-tablet-dark-thursday.png" });
  await tap(cdp, await rect(pg, ".tools .pill"));
  await sleep(500);
  await tap(cdp, await rect(pg, ".copy .chip:nth-child(1)"));
  await tap(cdp, await rect(pg, ".copy .chip:nth-child(2)"));
  await sleep(300);
  await shot(pg, "f02-tablet-copy-chips");
  await tap(cdp, await rect(pg, ".copy .primary"));
  await strip("f03-strip-copy-morph", await sequence(pg, 5, 90), "copy");
  await sleep(800);
  await tap(cdp, await rect(pg, ".tray .ghostbtn"));
  await sleep(800);
  await shot(pg, "f04-tablet-tray-list");
  await ctx.close();
}

await browser.close();
srv.close();
console.log(errors.length ? "PAGE ERRORS:\n" + errors.join("\n") : "no page errors");
