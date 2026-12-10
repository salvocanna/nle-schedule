// Drives the prototype with Playwright: touch emulation (CDP touch events), dark theme, reduced motion,
// keyboard, several card widths. Writes screenshots to ../shots and frame sequences to ../frames.
// Usage: serve ../proto on :8734 (python3 -m http.server 8734 -d proto), then: node tools/drive.mjs
import { createRequire } from "module";
import { mkdirSync, writeFileSync } from "fs";
const require = createRequire(import.meta.url);
const { chromium } = require("../../../../../frontend/node_modules/playwright-core");
const exe = process.env.HOME + "/Library/Caches/ms-playwright/chromium-1228/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const D = new URL("..", import.meta.url).pathname;
const URL0 = "http://127.0.0.1:8734/index.html";
mkdirSync(D + "shots", { recursive: true }); mkdirSync(D + "frames", { recursive: true });
const log = []; const say = (...a) => { const s = a.join(" "); console.log(s); log.push(s); };
const b = await chromium.launch({ executablePath: exe });

async function phone(opts = {}) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, ...opts });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => say("PAGE ERROR", e.message));
  await p.goto(URL0 + "?w=390"); await p.waitForTimeout(400);
  const cdp = await ctx.newCDPSession(p);
  return { ctx, p, cdp };
}
const rect = (p, sel, i = 0) => p.evaluate(([s, i]) => { const e = card.shadowRoot.querySelectorAll(s)[i]; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height }; }, [sel, i]);
const rowCtl = (p, startText, cls) => p.evaluate(([t, cls]) => {
  for (const row of card.shadowRoot.querySelectorAll(".col.open .row")) {
    const chip = row.querySelector(".tchip"); if (chip.firstChild.textContent === t) { const r = row.querySelector(cls).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }
  } return null; }, [startText, cls]);
const ops = (p) => p.evaluate(() => JSON.stringify(card.pendingOps));
const cardShot = async (p, name, full = false) => { const el = await p.$("unfold-schedule-card"); await el.screenshot({ path: D + "shots/" + name + ".png" }); };
// page.screenshot with a clip: element screenshots wait for the box to stop moving, which hides the motion.
const grab = (p, path) => p.screenshot({ path, clip: { x: 0, y: 0, width: p.viewportSize().width, height: Math.min(p.viewportSize().height, 1000) } });
async function frames(p, prefix, n, gap, during) {
  const t0 = Date.now();
  for (let i = 0; i < n; i++) { if (during) await during(i); await grab(p, `${D}frames/${prefix}-${String(i).padStart(2, "0")}.png`); await p.waitForTimeout(gap); }
  return Date.now() - t0;
}
const touch = (cdp, type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, radiusX: 8, radiusY: 8, force: 1 }] });
async function tap(cdp, p, x, y) { await touch(cdp, "touchStart", x, y); await p.waitForTimeout(60); await touch(cdp, "touchEnd", x, y); await p.waitForTimeout(30); }

// ---------- 1. phone, light, touch ----------
{
  const { ctx, p, cdp } = await phone();
  await cardShot(p, "01-week-phone-light");
  // unfold Wednesday, slowed 4x so the frame grabber (~25 fps) catches the morph
  await p.evaluate(() => (card.timeScale = 4));
  const col = await rect(p, ".col", 2);
  await tap(cdp, p, col.x, col.y);
  const ms = await frames(p, "unfold", 16, 90);
  say(`unfold: 16 frames in ${ms} ms at timeScale 4`);
  await p.evaluate(() => (card.timeScale = 1)); await p.waitForTimeout(500);
  await cardShot(p, "02-day-wed-phone");

  // temperature drag on the 17:00 bubble: press, hold, slide slowly right 110 px
  let b0 = await rowCtl(p, "17:00", ".bub");
  await touch(cdp, "touchStart", b0.x, b0.y); await p.waitForTimeout(250);
  let fi = 0;
  for (let dx = 0; dx <= 110; dx += 5) {
    await touch(cdp, "touchMove", b0.x + dx, b0.y + (dx % 3)); // a little vertical jitter
    await p.waitForTimeout(40);
    if (dx % 10 === 0) await grab(p, `${D}frames/dragtemp-${String(fi++).padStart(2, "0")}.png`);
  }
  await cardShot(p, "03-drag-temp-held");
  // jitter test: wobble ±6 px around a value boundary for a second; value should not flicker
  const vals = new Set();
  for (let i = 0; i < 20; i++) { await touch(cdp, "touchMove", b0.x + 110 + (i % 2 ? 6 : -6), b0.y); await p.waitForTimeout(30); vals.add(await p.evaluate(() => card.shadowRoot.querySelector(".loupe .v")?.textContent)); }
  say("temp drag: values seen while wobbling ±6px:", [...vals].join(","));
  await touch(cdp, "touchEnd", 0, 0);
  for (let i = 0; i < 6; i++) { await p.waitForTimeout(40); await grab(p, `${D}frames/dragtemp-${String(fi++).padStart(2, "0")}.png`); }
  say("after temp drag ops:", await ops(p));

  // time drag on 08:30 chip, down 64 px (≈ 3 steps of 15 min)
  const c0 = await rowCtl(p, "08:30", ".tchip");
  await touch(cdp, "touchStart", c0.x, c0.y); await p.waitForTimeout(200);
  for (let dy = 0; dy <= 64; dy += 4) { await touch(cdp, "touchMove", c0.x + (dy % 2), c0.y + dy); await p.waitForTimeout(35); }
  await cardShot(p, "04-drag-time-held");
  await touch(cdp, "touchEnd", 0, 0); await p.waitForTimeout(400);
  say("after time drag ops:", await ops(p));

  // ⋯ panel on 12:00, then split
  const m = await rowCtl(p, "12:00", ".more"); await tap(cdp, p, m.x, m.y); await p.waitForTimeout(450);
  await cardShot(p, "05-row-actions");
  const sp = await p.evaluate(() => { const b = [...card.shadowRoot.querySelectorAll(".panel .btn")].find((b) => b.textContent === "Split" && b.offsetParent); const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await p.evaluate(() => (card.timeScale = 4));
  await tap(cdp, p, sp.x, sp.y);
  await frames(p, "split", 10, 60);
  await p.evaluate(() => (card.timeScale = 1)); await p.waitForTimeout(400);
  await cardShot(p, "06-after-split");
  say("after split ops:", await ops(p));
  // delete the new 14:30 setpoint
  const m2 = await rowCtl(p, "14:30", ".more"); await tap(cdp, p, m2.x, m2.y); await p.waitForTimeout(400);
  const del = await p.evaluate(() => { const b = [...card.shadowRoot.querySelectorAll(".panel .del")].find((b) => b.offsetParent); const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await p.evaluate(() => (card.timeScale = 4));
  await tap(cdp, p, del.x, del.y);
  await frames(p, "delete", 8, 60);
  await p.evaluate(() => (card.timeScale = 1)); await p.waitForTimeout(400);
  say("after delete ops:", await ops(p));

  // review + preview
  const rv = await p.evaluate(() => { const b = [...card.shadowRoot.querySelectorAll(".tbar .btn")].find((b) => b.textContent === "Review"); const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await tap(cdp, p, rv.x, rv.y); await p.waitForTimeout(500);
  const pv = await p.evaluate(() => { const b = [...card.shadowRoot.querySelectorAll(".tact .btn")].find((b) => b.textContent.startsWith("Preview")); b.scrollIntoView(); const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await tap(cdp, p, pv.x, pv.y); await p.waitForTimeout(600);
  await cardShot(p, "07-review-preview");

  // back to week (shows edited Wednesday), then Saturday with its duplicate 12:00 setpoints
  await p.evaluate(() => (card.timeScale = 4));
  const bk = await p.evaluate(() => { const b = card.shadowRoot.querySelector(".tb .btn"); b.scrollIntoView(); const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await tap(cdp, p, bk.x, bk.y);
  await frames(p, "fold", 14, 90);
  await p.evaluate(() => (card.timeScale = 1)); await p.waitForTimeout(500);
  await cardShot(p, "08-week-after-edits");
  const sat = await rect(p, ".chip", 5); await tap(cdp, p, sat.x, sat.y); await p.waitForTimeout(700);
  const plus = await p.evaluate(() => { const rows = [...card.shadowRoot.querySelectorAll(".col.open .row")]; const r = rows.find((r) => r.querySelector(".tchip").firstChild.textContent === "17:00"); r.querySelector(".more").click(); return true; });
  await p.waitForTimeout(400);
  await p.evaluate(() => { const b = [...card.shadowRoot.querySelectorAll(".col.open .panel .btn")].find((b) => b.textContent === "+½°" && b.offsetParent); b.click(); });
  await p.waitForTimeout(250);
  await cardShot(p, "09-saturday-duplicate");
  say("saturday toast:", await p.evaluate(() => card.shadowRoot.querySelector(".toast").textContent));
  await ctx.close();
}

// ---------- 2. dark theme ----------
{
  const { ctx, p, cdp } = await phone({ colorScheme: "dark" });
  await p.goto(URL0 + "?w=390&override"); await p.waitForTimeout(400);
  await cardShot(p, "10-week-dark-override");
  const col = await rect(p, ".col", 0); await tap(cdp, p, col.x, col.y); await p.waitForTimeout(800);
  const b0 = await rowCtl(p, "06:30", ".bub");
  await touch(cdp, "touchStart", b0.x, b0.y); await p.waitForTimeout(200);
  for (let dx = 0; dx >= -60; dx -= 5) { await touch(cdp, "touchMove", b0.x + dx, b0.y); await p.waitForTimeout(35); }
  await cardShot(p, "11-day-dark-dragging");
  await touch(cdp, "touchEnd", 0, 0); await p.waitForTimeout(400);
  await cardShot(p, "12-day-dark");
  await ctx.close();
}

// ---------- 3. reduced motion: the unfold must land in one frame ----------
{
  const { ctx, p, cdp } = await phone({ reducedMotion: "reduce" });
  const col = await rect(p, ".col", 2);
  const before = await p.evaluate(() => card.shadowRoot.querySelector(".grid").style.height);
  await tap(cdp, p, col.x, col.y);
  const h1 = await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(card.shadowRoot.querySelector(".grid").style.height)))));
  await p.waitForTimeout(800);
  const h2 = await p.evaluate(() => card.shadowRoot.querySelector(".grid").style.height);
  say(`reduced motion: grid height ${before} -> ${h1} after 2 frames -> ${h2} after 800 ms`, h1 === h2 ? "(instant: OK)" : "(ANIMATED: FAIL)");
  await cardShot(p, "13-reduced-motion-day");
  await ctx.close();
}

// ---------- 4. desktop: wide card, mouse + keyboard ----------
{
  const ctx = await b.newContext({ viewport: { width: 1280, height: 1000 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage(); p.on("pageerror", (e) => say("PAGE ERROR", e.message));
  await p.goto(URL0 + "?w=1000"); await p.waitForTimeout(400);
  await cardShot(p, "14-week-desktop-1000");
  // keyboard only
  await p.keyboard.press("Tab"); // range input in the demo chrome
  await p.keyboard.press("Tab"); // today's chip (roving tabindex)
  await p.keyboard.press("ArrowRight");
  const f1 = await p.evaluate(() => card.shadowRoot.activeElement?.getAttribute("aria-label"));
  await p.keyboard.press("Enter"); await p.waitForTimeout(700);
  const f2 = await p.evaluate(() => card.shadowRoot.activeElement?.textContent);
  const seq = [];
  for (let i = 0; i < 6; i++) { await p.keyboard.press("Tab"); seq.push(await p.evaluate(() => { const a = card.shadowRoot.activeElement; return `${a?.getAttribute("role") ?? a?.tagName}:${a?.getAttribute("aria-label") ?? a?.textContent}=${a?.getAttribute("aria-valuetext") ?? ""}`; })); }
  say("keyboard: chip after ArrowRight =", f1, "| focus after Enter =", f2);
  say("keyboard tab order:", seq.join(" | "));
  // now on 06:30 row? find the first temperature slider and press ArrowUp 3x, PageDown on time
  await p.evaluate(() => [...card.shadowRoot.querySelectorAll(".col.open .bub")].find((b) => b.getAttribute("aria-disabled") === "false").focus());
  for (let i = 0; i < 3; i++) await p.keyboard.press("ArrowUp");
  await p.waitForTimeout(300);
  await cardShot(p, "15-day-desktop-1000-keyboard");
  say("keyboard ops (3x ArrowUp coalesce to one):", await ops(p));
  await p.keyboard.press("Escape"); await p.waitForTimeout(600);
  say("after Escape focus:", await p.evaluate(() => card.shadowRoot.activeElement?.getAttribute("aria-label")));
  // mouse drag on a bubble (no touch)
  await p.evaluate(() => card.shadowRoot.querySelectorAll(".chip")[4].click()); await p.waitForTimeout(700);
  const bb = await rowCtl(p, "12:00", ".bub");
  await p.mouse.move(bb.x, bb.y); await p.mouse.down();
  for (let dx = 0; dx <= 45; dx += 3) { await p.mouse.move(bb.x + dx, bb.y); await p.waitForTimeout(16); }
  await cardShot(p, "16-desktop-mouse-drag");
  await p.mouse.up(); await p.waitForTimeout(300);
  say("mouse drag ops:", await ops(p));
  try { const snap = await p.locator("unfold-schedule-card").ariaSnapshot(); writeFileSync(D + "shots/aria-snapshot-desktop-day.txt", snap); say("aria snapshot lines:", snap.split("\n").length); } catch (e) { say("aria snapshot failed:", e.message); }
  // tablet kiosk, 760 px card
  await p.setViewportSize({ width: 820, height: 1180 }); await p.goto(URL0 + "?w=780"); await p.waitForTimeout(300);
  await p.evaluate(() => card.shadowRoot.querySelectorAll(".chip")[1].click()); await p.waitForTimeout(800);
  await cardShot(p, "17-tablet-780-day");
  // narrow card in a dashboard column
  await p.goto(URL0 + "?w=300"); await p.waitForTimeout(300);
  await cardShot(p, "18-narrow-300-week");
  await p.evaluate(() => card.shadowRoot.querySelectorAll(".chip")[3].click()); await p.waitForTimeout(800);
  await cardShot(p, "19-narrow-300-day");
  // resize the card while a day is open: layout follows
  await p.goto(URL0 + "?w=420"); await p.waitForTimeout(300);
  await p.evaluate(() => card.shadowRoot.querySelectorAll(".chip")[0].click()); await p.waitForTimeout(700);
  await p.evaluate(() => (document.getElementById("wrap").style.width = "900px")); await p.waitForTimeout(700);
  await cardShot(p, "20-resized-open-day-900");
  await ctx.close();
}
writeFileSync(D + "shots/drive-log.txt", log.join("\n") + "\n");
await b.close();
