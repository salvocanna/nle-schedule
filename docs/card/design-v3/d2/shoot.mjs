// node shoot.mjs  (static server on :8762 serving this folder)
// Drives the prototype with Playwright: touch emulation (real CDP touch events, so the card
// receives pointerType "touch"), dark theme, reduced motion; saves screenshots and frame sequences.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const here = fileURLToPath(new URL(".", import.meta.url));
const { chromium } = createRequire(here + "../../../../frontend/package.json")("playwright-core");
const exe = process.env.HOME + "/Library/Caches/ms-playwright/chromium-1228/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const URL_ = "http://127.0.0.1:8762/index.html";
const out = here + "shots/";
mkdirSync(out, { recursive: true });
const only = process.argv[2];

const browser = await chromium.launch({ executablePath: exe });
const errors = [];

async function ctx(opts) {
  const c = await browser.newContext(opts);
  const p = await c.newPage();
  p.on("pageerror", (e) => errors.push(String(e)));
  p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  return p;
}
const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true };
const tablet = { viewport: { width: 1024, height: 768 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true };
const desk = { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 };

// In-card helpers: everything lives in shadow roots, so find via JS.
const box = (p, sel) =>
  p.evaluate((sel) => {
    const r = document.querySelector("mock-dashboard").card.shadowRoot.querySelector(sel).getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height, top: r.y, left: r.x };
  }, sel);
const dots = (p) =>
  p.evaluate(() =>
    [...document.querySelector("mock-dashboard").card.shadowRoot.querySelectorAll("button.dot")].map((b) => {
      const r = b.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    }),
  );
async function touch(p) {
  const cdp = await p.context().newCDPSession(p);
  const send = (type, pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y]) => ({ x, y, id: 1 })) });
  return {
    async tap(x, y) {
      await send("touchStart", [[x, y]]);
      await p.waitForTimeout(60);
      await send("touchEnd", []);
    },
    // Slow drag: n steps, `ms` per step; optional frame capture.
    async drag(x, y, dx, dy, { n = 20, ms = 40, frames = null, every = 4 } = {}) {
      await send("touchStart", [[x, y]]);
      await p.waitForTimeout(120);
      for (let i = 1; i <= n; i++) {
        await send("touchMove", [[x + (dx * i) / n, y + (dy * i) / n]]);
        await p.waitForTimeout(ms);
        if (frames && i % every === 0) await shot(p, `${frames}-${String(i).padStart(2, "0")}`);
      }
      if (frames) await shot(p, `${frames}-held`);
      await send("touchEnd", []);
    },
  };
}
async function shot(p, name) {
  await p.screenshot({ path: out + name + ".png" });
}
async function frames(p, name, count = 8, gap = 70) {
  for (let i = 0; i < count; i++) {
    await shot(p, `${name}-${String(i).padStart(2, "0")}`);
    await p.waitForTimeout(gap);
  }
}
const settle = (p) => p.waitForTimeout(900);

// ---------- 1. phone, light: overview, open (frames), drag temperature (frames), drag time (frames), review ----------
if (!only || only === "phone") {
  const p = await ctx(phone);
  await p.goto(URL_);
  await settle(p);
  await shot(p, "01-phone-week");
  const t = await touch(p);
  await p.evaluate(() => (globalThis.__motionScale = 0.25)); // slow springs for frames
  await p.evaluate(() => document.querySelector("mock-dashboard").card.style.setProperty("--motion-scale", "4"));
  const mon = await box(p, ".row:nth-child(1) .rowbtn");
  await t.tap(mon.x, mon.y);
  await frames(p, "02-phone-open", 10, 90);
  await p.evaluate(() => (globalThis.__motionScale = 1));
  await p.evaluate(() => document.querySelector("mock-dashboard").card.style.removeProperty("--motion-scale"));
  await settle(p);
  await shot(p, "03-phone-day");
  let d = await dots(p);
  // 17:00 dot (index 3): slow vertical slide upwards by 80 px -> about +1.5 °C at 26 px per step
  await t.drag(d[3].x, d[3].y, 0, -80, { n: 24, ms: 45, frames: "04-phone-drag-temp", every: 6 });
  await settle(p);
  await shot(p, "05-phone-after-temp");
  d = await dots(p);
  // 08:30 dot (index 1): sideways -> hours magnify around it
  await t.drag(d[1].x, d[1].y, 90, 0, { n: 24, ms: 45, frames: "06-phone-drag-time", every: 6 });
  await settle(p);
  await shot(p, "07-phone-after-time");
  // tap the chart at ~14:00 -> ghost + Add
  const plot = await box(p, ".plot");
  await t.tap(plot.left + 34 + ((plot.w - 48) * 15) / 24, plot.top + plot.h * 0.6);
  await settle(p);
  await shot(p, "08-phone-ghost");
  const add = await p.evaluate(() => {
    const b = [...document.querySelector("mock-dashboard").card.shadowRoot.querySelectorAll(".inspector .pill")].find((x) => x.textContent.trim() === "Add");
    const r = b.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  await t.tap(add.x, add.y);
  await p.waitForTimeout(120);
  await shot(p, "09-phone-added-grow");
  await settle(p);
  await shot(p, "10-phone-added");
  // review sheet
  const rv = await p.evaluate(() => {
    const b = [...document.querySelector("mock-dashboard").card.shadowRoot.querySelectorAll(".bar .pill")].find((x) => x.textContent.trim() === "Review");
    const r = b.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  await t.tap(rv.x, rv.y);
  await settle(p);
  const pv = await p.evaluate(() => {
    const b = [...document.querySelector("mock-dashboard").card.shadowRoot.querySelectorAll(".sheetbody .pill")].find((x) => x.textContent.includes("Preview"));
    b.scrollIntoView({ block: "center" });
    const r = b.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  await t.tap(pv.x, pv.y);
  await p.waitForTimeout(700);
  await p.screenshot({ path: out + "11-phone-review.png", fullPage: true });
  const ops = await p.evaluate(() => document.querySelector("mock-dashboard").card.ops);
  console.log("phone ops:", JSON.stringify(ops));
  await p.context().close();
}

// ---------- 2. phone, dark + reduced motion: open is instant, Saturday conflict ----------
if (!only || only === "dark") {
  const p = await ctx({ ...phone, colorScheme: "dark", reducedMotion: "reduce" });
  await p.goto(URL_ + "?override");
  await settle(p);
  await shot(p, "20-dark-week-override");
  const t = await touch(p);
  const sat = await box(p, ".row:nth-child(6) .rowbtn");
  await t.tap(sat.x, sat.y);
  await p.waitForTimeout(50);
  await shot(p, "21-dark-reduced-open-50ms"); // already fully open: no animation
  const d = await dots(p);
  // try to edit 17:00 on Saturday -> refused because of the doubled 12:00
  await t.drag(d[d.length - 2].x, d[d.length - 2].y, 0, -60, { n: 10, ms: 30 });
  await p.waitForTimeout(300);
  await shot(p, "22-dark-conflict-toast");
  // tap the doubled dot -> keep one
  const d2 = await dots(p);
  await t.tap(d2[1].x, d2[1].y);
  await p.waitForTimeout(200);
  await shot(p, "23-dark-twin-choose");
  await p.context().close();
}

// ---------- 3. tablet + desktop widths, keyboard ----------
if (!only || only === "wide") {
  const p = await ctx(tablet);
  await p.goto(URL_ + "?w=980");
  await settle(p);
  await shot(p, "30-tablet-week");
  const t = await touch(p);
  const wed = await box(p, ".row:nth-child(3) .rowbtn");
  await t.tap(wed.x, wed.y);
  await settle(p);
  const d = await dots(p);
  await t.drag(d[2].x, d[2].y, 0, -55, { n: 12, ms: 40, frames: "31-tablet-drag", every: 12 });
  await settle(p);
  await shot(p, "32-tablet-day");
  await p.context().close();

  const k = await ctx(desk);
  await k.goto(URL_ + "?w=560");
  await settle(k);
  await shot(k, "40-desk-560-week");
  // keyboard only: Tab to Monday, Enter, Tab to the first dot, ArrowUp x3, ArrowRight x2
  await k.keyboard.press("Tab");
  await k.keyboard.press("Enter");
  await settle(k);
  for (let i = 0; i < 4; i++) await k.keyboard.press("Tab");
  const focused = await k.evaluate(() => document.querySelector("mock-dashboard").card.shadowRoot.activeElement?.getAttribute("aria-valuetext"));
  console.log("focused:", focused);
  for (let i = 0; i < 3; i++) await k.keyboard.press("ArrowUp");
  await k.keyboard.press("ArrowRight");
  await k.keyboard.press("ArrowRight");
  await settle(k);
  await shot(k, "41-desk-keyboard");
  const live = await k.evaluate(() => document.querySelector("mock-dashboard").card.shadowRoot.querySelector(".sr").textContent);
  console.log("live region:", live, "| ops:", JSON.stringify(await k.evaluate(() => document.querySelector("mock-dashboard").card.ops)));
  await k.context().close();

  const n = await ctx({ ...phone, viewport: { width: 320, height: 700 } });
  await n.goto(URL_);
  await settle(n);
  const t2 = await touch(n);
  const fri = await box(n, ".row:nth-child(5) .rowbtn");
  await t2.tap(fri.x, fri.y);
  await settle(n);
  await shot(n, "50-narrow-320-day");
  await n.context().close();
}

// ---------- 4. day-switch morph (swipe) and delete (sink + fade), slowed for frames ----------
if (!only || only === "morph") {
  const p = await ctx(phone);
  await p.goto(URL_);
  await settle(p);
  const t = await touch(p);
  const tue = await box(p, ".row:nth-child(2) .rowbtn");
  await t.tap(tue.x, tue.y);
  await settle(p);
  await p.evaluate(() => (globalThis.__motionScale = 0.25));
  const plot = await box(p, ".plot");
  // swipe left on the chart background (between dots, low in the chart) -> Wednesday morphs out of Tuesday
  await t.drag(plot.x + 100, plot.top + plot.h - 40, -140, 0, { n: 8, ms: 16 });
  await frames(p, "60-morph-swipe", 8, 60);
  await p.evaluate(() => (globalThis.__motionScale = 1));
  await settle(p);
  // delete the 12:00 dot via the inspector
  const d = await dots(p);
  await t.tap(d[2].x, d[2].y);
  await settle(p);
  await p.evaluate(() => (globalThis.__motionScale = 0.25));
  const del = await p.evaluate(() => {
    const b = [...document.querySelector("mock-dashboard").card.shadowRoot.querySelectorAll(".inspector .pill")].find((x) => x.textContent.trim() === "Delete");
    const r = b.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  await t.tap(del.x, del.y);
  await frames(p, "61-delete-sink", 6, 60);
  await p.context().close();
}

await browser.close();
console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "no page errors");
