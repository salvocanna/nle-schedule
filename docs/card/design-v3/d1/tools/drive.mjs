// Drives the prototype with Playwright: touch emulation, dark theme, reduced motion, frame sequences.
// node tools/drive.mjs   (from docs/card/design-v3/d1)
import { chromium } from "../../../../../frontend/node_modules/playwright-core/index.mjs";
import http from "node:http";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import os from "node:os";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../proto");
const shots = path.resolve(here, "../shots");
mkdirSync(shots, { recursive: true });
const types = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json" };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/\/$/, "/index.html"));
  try { const b = readFileSync(p); res.writeHead(200, { "content-type": types[path.extname(p)] ?? "text/plain" }); res.end(b); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/`;
const exe = path.join(os.homedir(), "Library/Caches/ms-playwright/chromium-1228/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing");
const browser = await chromium.launch({ executablePath: exe });
const log = [];
const note = (...a) => { const s = a.join(" "); log.push(s); console.log(s); };

const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true };
async function open(ctxOpts, query = "") {
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => note("PAGE ERROR", e.message));
  page.on("console", (m) => m.type() === "error" && note("console error", m.text()));
  await page.goto(base + "index.html" + query);
  await page.waitForFunction(() => window.card);
  await page.waitForFunction(() => window.card?.shadowRoot?.querySelector(".week"));
  const cdp = await ctx.newCDPSession(page);
  return { ctx, page, cdp };
}
const sr = (page, sel) => page.locator("schedule-ribbons-card").locator(sel);
const center = async (loc) => { await loc.evaluate((el) => el.scrollIntoView({ block: "center" })); await loc.page().waitForTimeout(150); const b = await loc.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
async function touchDrag(page, cdp, loc, dx, dy, { steps = 20, ms = 25, shotAt, shotName } = {}) {
  const c = await center(loc);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: c.x, y: c.y }] });
  for (let i = 1; i <= steps; i++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: c.x + (dx * i) / steps, y: c.y + (dy * i) / steps }] });
    await page.waitForTimeout(ms);
    if (shotAt === i) await page.screenshot({ path: path.join(shots, shotName) });
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.waitForTimeout(60);
}
async function touchTap(cdp, page, loc) {
  const c = await center(loc);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: c.x, y: c.y }] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.waitForTimeout(450);
}
/** Click a day head, freeze its animations, and screenshot them at fixed times. */
async function frames(page, day, name, times = [0, 60, 120, 180, 240, 320, 420, 600]) {
  const n = await page.evaluate(async (d) => {
    window.card.shadowRoot.querySelector(`[data-day="${d}"] .head`).click();
    await window.card.updateComplete; await Promise.resolve();
    const a = window.card.shadowRoot.getAnimations(); a.forEach((x) => x.pause()); return a.length;
  }, day);
  for (const t of times) {
    await page.evaluate((t) => window.card.shadowRoot.getAnimations().forEach((a) => (a.currentTime = t)), t);
    await page.locator("#slot").screenshot({ path: path.join(shots, `${name}-${String(t).padStart(3, "0")}ms.png`) });
  }
  await page.evaluate(() => window.card.shadowRoot.getAnimations().forEach((a) => a.finish()));
  return n;
}
const val = (page, sel, attr = "aria-valuenow") => sr(page, sel).first().getAttribute(attr);

// ---------- 1. phone, light ----------
{
  const { ctx, page, cdp } = await open({ ...phone, colorScheme: "light" });
  await page.locator("#slot").screenshot({ path: path.join(shots, "01-phone-week-light.png") });
  const n = await frames(page, 0, "seq-open-monday");
  note(`open Monday: ${n} animations captured in frame sequence`);
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(shots, "02-phone-monday-open.png"), fullPage: true });

  // temperature drag on the 17:00 bubble (Mon key 3, 21.5)
  const bub = sr(page, '[data-row="0.3"] .bubble');
  note("Mon 17:00 before:", await bub.getAttribute("aria-valuenow"));
  await touchDrag(page, cdp, bub, 60, 4, { steps: 24, ms: 30, shotAt: 14, shotName: "03-phone-drag-temp.png" });
  note("Mon 17:00 after +60px touch drag:", await bub.getAttribute("aria-valuenow"), "(pxPerStep is at least 14)");
  // slow jitter: tiny back-and-forth under 6px must not change anything
  const before = await sr(page, '[data-row="0.2"] .bubble').getAttribute("aria-valuenow");
  await touchDrag(page, cdp, sr(page, '[data-row="0.2"] .bubble'), 5, 3, { steps: 10 });
  note("jitter 5px on 12:00 bubble: before", before, "after", await sr(page, '[data-row="0.2"] .bubble').getAttribute("aria-valuenow"), "(tap opens lens)");
  await page.screenshot({ path: path.join(shots, "04-phone-lens.png"), fullPage: true });
  // time drag on the 08:30 pill
  const scroll0 = await page.evaluate(() => scrollY);
  const pill = sr(page, '[data-row="0.1"] .time');
  await touchDrag(page, cdp, pill, 2, 40, { steps: 20, ms: 30, shotAt: 12, shotName: "05-phone-drag-time.png" });
  note("Mon 08:30 pill after +40px vertical drag:", await pill.getAttribute("aria-valuetext"), "page scrolled by", (await page.evaluate(() => scrollY)) - scroll0, "px");
  // split the selected (12:00) period through the lens
  // the 12:00 lens is still open from the tap above
  await touchTap(cdp, page, sr(page, ".lens .pill").filter({ hasText: "Split" }));
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(shots, "06-phone-split.png") });
  // delete the 22:30 setpoint
  await touchTap(cdp, page, sr(page, '[data-row="0.4"] .bubble'));
  note("selected after tap on 22:30:", await page.evaluate(() => window.card._sel));
  await touchTap(cdp, page, sr(page, ".lens .pill.danger"));
  await page.waitForTimeout(400);
  note("rows on Monday now:", await sr(page, '[data-day="0"] .row').count());
  // keyboard: Tuesday 06:30 bubble +2 steps
  await page.evaluate(() => window.card.shadowRoot.querySelector('[data-day="0"] .head').click());
  await page.waitForTimeout(700);
  await sr(page, '[data-day="1"] .head').focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(700);
  await sr(page, '[data-row="1.0"] .bubble').focus();
  await page.keyboard.press("ArrowRight"); await page.keyboard.press("ArrowRight");
  await sr(page, '[data-row="1.0"] .time').focus();
  await page.keyboard.press("PageDown");
  note("keyboard Tue first setpoint:", await sr(page, '[data-row="1.0"] .bubble').getAttribute("aria-valuetext"), await sr(page, '[data-row="1.0"] .time').getAttribute("aria-valuetext"));
  note("live region says:", await sr(page, ".sr").textContent());
  await page.keyboard.press("Tab");
  await page.screenshot({ path: path.join(shots, "07-phone-keyboard-focus.png") });
  // tray + preview
  if ((await sr(page, ".trayhead").getAttribute("aria-expanded")) !== "true") await sr(page, ".trayhead").click();
  await page.waitForTimeout(400);
  await sr(page, ".pill.primary").click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(shots, "08-phone-tray-preview.png") });
  const ops = await page.evaluate(() => window.card.ops());
  note("ops:", JSON.stringify(ops));
  writeFileSync(path.join(shots, "ops-after-phone-session.json"), JSON.stringify(ops, null, 2));
  // touch target audit
  const small = await page.evaluate(() => [...window.card.shadowRoot.querySelectorAll("button")].map((b) => {
    const r = b.getBoundingClientRect(); return { c: b.className, t: b.textContent.trim().slice(0, 14), w: Math.round(r.width), h: Math.round(r.height) };
  }).filter((b) => b.w && (b.w < 44 || b.h < 44)));
  note("buttons under 44px:", JSON.stringify(small));
  await ctx.close();
}

// ---------- 2. phone, dark, Saturday conflict, override ----------
{
  const { ctx, page, cdp } = await open({ ...phone, colorScheme: "dark" }, "?override=1&day=5&t=" + (13 * 3600));
  await page.locator("#slot").screenshot({ path: path.join(shots, "10-phone-week-dark-override.png") });
  await touchTap(cdp, page, sr(page, '[data-day="5"] .head'));
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(shots, "11-phone-saturday-conflict-dark.png"), fullPage: true });
  await sr(page, ".conflict .pill").last().click();
  await page.waitForTimeout(500);
  await sr(page, ".trayhead").click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(shots, "12-phone-conflict-resolved-dark.png"), fullPage: true });
  note("Saturday ops:", JSON.stringify(await page.evaluate(() => window.card.ops())));
  await ctx.close();
}

// ---------- 3. reduced motion ----------
{
  const { ctx, page } = await open({ ...phone, colorScheme: "light", reducedMotion: "reduce" });
  const n = await page.evaluate(async () => {
    window.card.shadowRoot.querySelector('[data-day="2"] .head').click();
    await window.card.updateComplete; await Promise.resolve();
    return window.card.shadowRoot.getAnimations().length;
  });
  note("reduced motion: animations after opening Wednesday =", n);
  await page.screenshot({ path: path.join(shots, "13-phone-reduced-motion.png"), fullPage: true });
  await ctx.close();
}

// ---------- 4. wide card (tablet / desktop) ----------
for (const [name, w, scheme] of [["tablet-760-light", 760, "light"], ["desktop-1000-dark", 1000, "dark"]]) {
  const { ctx, page } = await open({ viewport: { width: w + 60, height: 1000 }, deviceScaleFactor: 1, hasTouch: name.startsWith("tablet"), colorScheme: scheme }, `?w=${w}`);
  await page.locator("#slot").screenshot({ path: path.join(shots, `20-${name}-week.png`) });
  await page.evaluate(() => window.card.shadowRoot.querySelector('[data-day="1"] .head').click());
  await page.waitForTimeout(800);
  await sr(page, '[data-row="1.4"] .bubble').click();
  await page.waitForTimeout(600);
  await page.locator("#slot").screenshot({ path: path.join(shots, `21-${name}-tuesday-lens.png`) });
  await ctx.close();
}

// ---------- 5. narrow card in a dashboard column (300 px) ----------
{
  const { ctx, page } = await open({ ...phone, colorScheme: "light" }, "?w=300");
  await page.evaluate(() => window.card.shadowRoot.querySelector('[data-day="4"] .head').click());
  await page.waitForTimeout(800);
  await sr(page, '[data-row="4.4"] .bubble').click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(shots, "30-narrow-300-friday.png"), fullPage: true });
  await ctx.close();
}

writeFileSync(path.join(shots, "drive-log.txt"), log.join("\n") + "\n");
await browser.close();
server.close();
