// End-to-end checks of the built bundle in Chromium at 280/360/768/1280 px.
// Usage: node e2e/run.mjs [outdir]   (screenshots go to outdir, default e2e/out/shots)
import { build } from "esbuild";
import { createServer } from "node:http";
import { readFile, mkdir, copyFile } from "node:fs/promises";
import { existsSync, readdirSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { homedir } from "node:os";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const repo = resolve(import.meta.dirname, "../..");
const out = resolve(import.meta.dirname, "out");
const shots = resolve(process.argv[2] ?? join(out, "shots"));
await mkdir(shots, { recursive: true });
await build({ entryPoints: [join(import.meta.dirname, "harness.ts")], bundle: true, format: "esm", outfile: join(out, "harness.js"),
  external: ["/custom_components/*"], logLevel: "warning", target: "es2022" });
await copyFile(join(import.meta.dirname, "index.html"), join(out, "index.html"));

const types = { ".js": "text/javascript", ".html": "text/html" };
const server = createServer(async (req, res) => {
  const path = new URL(req.url, "http://x").pathname;
  const file = path.startsWith("/custom_components/") ? join(repo, path) : join(out, path === "/" ? "index.html" : path);
  let body;
  try { body = await readFile(file); } catch { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" });
  res.end(body);
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/index.html`;

const cache = join(homedir(), "Library/Caches/ms-playwright");
const dir = existsSync(cache) ? readdirSync(cache).filter((d) => /^chromium-\d+$/.test(d)).sort().at(-1) : undefined;
const exe = dir ? join(cache, dir, "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing") : "/opt/pw-browsers/chromium";
const browser = await chromium.launch({ executablePath: existsSync(exe) ? exe : undefined });

const results = [];
async function check(name, fn) {
  try { await fn(); results.push(["PASS", name]); }
  catch (e) { results.push(["FAIL", name, e.message.split("\n").slice(0, 8).join(" | ")]); }
}

// Tuesday 2026-12-08 10:40 London.
const NOW = new Date("2026-12-08T10:40:00Z");
async function open(width, opts = {}, query = "") {
  const ctx = await browser.newContext({
    viewport: { width, height: width < 600 ? 800 : 900 }, deviceScaleFactor: 2, timezoneId: "Europe/London",
    hasTouch: width < 600, isMobile: width < 600, reducedMotion: opts.reducedMotion ?? "no-preference",
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && !/favicon|404/.test(m.text() + m.location().url) && errors.push(m.text()));
  page.on("requestfailed", (r) => errors.push(`request failed: ${r.url()}`));
  page.on("response", (r) => r.status() >= 400 && !r.url().endsWith("favicon.ico") && errors.push(`${r.status()} ${r.url()}`));
  await page.clock.install({ time: NOW });
  await page.goto(base + query);
  await page.waitForFunction(() => window.__ready);
  await page.waitForTimeout(100);
  return { page, ctx, errors };
}
const dayOpen = (page) => page.waitForFunction(() => { const k = window.__ctl; return k.em && k.morph.x > 0.98 && k.sr.querySelectorAll(".handles .h[tabindex='0']").length >= 5; });
const ringLoaded = (page) => page.waitForFunction(() => !!window.__ctl.rm);
// The list editor now opens from a day's inspector ("List"); the ring's tap opens today.
async function openList(page) {
  await ringLoaded(page);
  await card(page).locator(".dial").click();
  await dayOpen(page);
  await card(page).locator(".insp .list").click();
}
const noHScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const card = (page) => page.locator("nle-schedule-card");

for (const w of [280, 360, 768, 1280]) {
  await check(`${w}px glance: ring heading, seven day bars, no horizontal scroll`, async () => {
    const { page, ctx, errors } = await open(w);
    const c = card(page);
    assert.equal(await c.locator("h2").innerText(), "Heating");
    assert.equal(await c.locator(".row").count(), 7);
    assert.equal(await c.locator(".row.today").count(), 1);
    assert.match(await c.locator(".row.today").getAttribute("aria-label"), /^Tuesday, /);
    assert.equal(await c.locator(".arcs circle").count() > 0, true);
    assert.match(await c.locator(".roomt b").innerText(), /20\.4°/);
    assert.match(await c.locator(".tgt b").innerText(), /^\d+\.\d°$/);
    assert.match(await c.locator(".until").innerText(), /until/);
    assert.match(await c.locator(".hero").getAttribute("aria-label"), /^Room 20\.4 degrees\./);
    assert.ok(await noHScroll(page), "horizontal scroll");
    await page.waitForTimeout(700);
    await page.screenshot({ path: join(shots, `glance-${w}.png`), fullPage: true });
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  await check(`${w}px inline edit: tap a day, change points, preview calls the service and sends nothing`, async () => {
    const { page, ctx, errors } = await open(w);
    const c = card(page);
    await c.locator(".row").nth(1).click(); // Tuesday
    const handles = c.locator(".handles .h[tabindex='0']");
    await page.waitForFunction(() => { const k = window.__ctl; return k.em && k.morph.x > 0.98 && k.sr.querySelectorAll(".handles .h[tabindex='0']").length >= 5; });
    await page.waitForTimeout(600); // let the bar grow into the chart
    assert.match(await c.locator(".titles").innerText(), /Tuesday/);
    // 2nd setpoint: +0.5 °C and +15 min with the keyboard (focus selects it)
    await handles.nth(1).focus();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowRight");
    await c.locator(".insp .selp .add").click();
    await page.waitForTimeout(400);
    // time and temperature of one stored entry are one change; the new point is another
    assert.match(await c.locator(".bar .count").innerText(), /2\s*changes/);
    assert.equal(await c.locator(".row").nth(1).evaluate((e) => e.classList.contains("changed")), true);
    await page.screenshot({ path: join(shots, `day-${w}.png`) });
    await c.locator(".bar .prevw").click();
    await c.locator(".sheet .st.ok").first().waitFor();
    const text = await c.locator(".sheet").innerText();
    assert.match(text, /nothing was sent/i);
    assert.match(text, /byte-identical/);
    assert.equal(await c.locator(".sheet .ba").count(), 1);
    assert.equal(await c.locator(".sheet ul li").count(), 2);
    await page.waitForTimeout(500);
    await page.screenshot({ path: join(shots, `preview-${w}.png`) });
    const calls = await page.evaluate(() => window.__calls);
    assert.equal(calls.length, 1);
    const call = calls[0];
    assert.equal(call.type, "call_service"); assert.equal(call.domain, "nle_schedule"); assert.equal(call.service, "preview_set_schedule");
    assert.equal(call.return_response, true);
    assert.equal(call.service_data.config_entry_id, "entry1");
    assert.equal(call.service_data.base_sha256, "a".repeat(64));
    assert.deepEqual(call.service_data.changes.map((o) => o.op).sort(), ["add", "move", "set_temp"]);
    assert.ok(call.service_data.changes.every((o) => o.day === "1"));
    // Done closes the sheet; Undo steps back one edit.
    await c.locator(".sheet .done").click();
    await c.locator(".bar .undo").click();
    assert.match(await c.locator(".bar .count").innerText(), /1\s*change\b/);
    assert.ok(await noHScroll(page), "horizontal scroll");
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  await check(`${w}px editor: list edit → review shows diff, request, nothing sent`, async () => {
    const { page, ctx, errors } = await open(w);
    await openList(page);
    const ed = page.locator("nle-schedule-editor");
    const dlg = ed.locator("dialog[data-name=main]");
    await dlg.waitFor({ state: "visible" });
    await page.waitForTimeout(400); // let the open animation finish
    assert.match(await ed.locator("#ttl").innerText(), /Edit Tuesday/);
    const box = await dlg.boundingBox();
    assert.ok(box.width <= w + 0.5, `dialog ${box.width} > ${w}`);
    if (w < 600) assert.ok(Math.abs(box.width - w) < 1 && box.y < 1, `phone editor not full-screen: ${JSON.stringify(box)}`);
    await page.screenshot({ path: join(shots, `editor-${w}.png`) });
    // temp +0.5 on the 2nd setpoint (Tue 05:45 22.4 → shows 22.5 → 23.0)
    const row = ed.locator(".list li.row").nth(1);
    await row.locator(".ctl.temp .btn").nth(1).click();
    assert.equal(await row.locator(".tempval").innerText(), "23°");
    // time −15 min on the 3rd, via keyboard
    const timeSpin = ed.locator(".list li.row").nth(2).locator(".ctl.time [role=spinbutton]");
    await timeSpin.focus();
    await page.keyboard.press("ArrowDown");
    assert.equal(await ed.locator(".list li.row").nth(2).locator(".ctl.time [role=spinbutton]").innerText(), "07:30");
    await ed.locator("#add").click();
    assert.equal(await ed.locator(".list li.row").count(), 9);
    await ed.getByRole("button", { name: /Review changes \(3\)/ }).click();
    const rv = ed.locator("dialog[data-name=review]");
    await rv.locator(".ok strong").waitFor();
    assert.match(await rv.innerText(), /nothing was sent/i);
    assert.match(await rv.innerText(), /byte-identical/);
    assert.equal(await rv.locator(".diff li").count(), 3);
    await rv.locator("summary").click();
    await page.screenshot({ path: join(shots, `review-${w}.png`) });
    const rb = await rv.boundingBox();
    assert.ok(rb.x >= -0.5 && rb.x + rb.width <= w + 0.5, `review sheet overflows: ${JSON.stringify(rb)}`);
    const calls = await page.evaluate(() => window.__calls);
    assert.equal(calls.length, 1);
    const c = calls[0];
    assert.equal(c.type, "call_service"); assert.equal(c.service, "preview_set_schedule"); assert.equal(c.return_response, true);
    assert.deepEqual(c.service_data.changes.map((o) => o.op), ["set_temp", "move", "add"]);
    assert.equal(c.service_data.config_entry_id, "entry1");
    assert.ok(await noHScroll(page), "horizontal scroll");
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

await check("360px timeline: drag a handle moves by 15-min steps and commits on release", async () => {
  const { page, ctx, errors } = await open(360);
  await openList(page);
  const ed = page.locator("nle-schedule-editor");
  await ed.getByRole("button", { name: "Timeline" }).click();
  await page.waitForTimeout(100);
  const sc = ed.locator(".tl-scroll");
  assert.equal(await sc.evaluate((e) => getComputedStyle(e).touchAction), "pan-y");
  const handle = ed.locator(".handle").first();
  assert.equal(await handle.evaluate((e) => getComputedStyle(e).touchAction), "none");
  await handle.scrollIntoViewIfNeeded();
  const before = await handle.evaluate((h) => h.closest(".block").querySelector(".b-time").textContent);
  const b = await handle.boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2 + i * 4);
  await page.screenshot({ path: join(shots, "timeline-drag-360.png") });
  await page.mouse.up();
  await page.waitForTimeout(100);
  const [h, m] = before.split(":").map(Number);
  const t = h * 60 + m + 30; // 32 px at 64 px/h = 30 min
  const expected = `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
  assert.ok(await ed.locator(".b-time", { hasText: expected }).count(), `no block at ${expected}`);
  assert.match(await ed.getByRole("button", { name: /Review changes/ }).innerText(), /\(1\)/);
  assert.deepEqual(errors, []);
  await ctx.close();
});

await check("1280px editor shows list and timeline side by side", async () => {
  const { page, ctx } = await open(1280);
  await openList(page);
  const ed = page.locator("nle-schedule-editor");
  await ed.locator(".timeline").waitFor({ state: "visible" });
  assert.ok(await ed.locator(".list").isVisible());
  await ctx.close();
});

await check("copy day, undo, redo", async () => {
  const { page, ctx } = await open(768);
  await openList(page);
  const ed = page.locator("nle-schedule-editor");
  await ed.getByRole("button", { name: "Copy…" }).click();
  await ed.getByRole("checkbox", { name: "Saturday" }).check();
  await ed.locator(".copy .btn.primary").click();
  await ed.getByRole("button", { name: "Saturday" }).click();
  assert.equal(await ed.locator(".list li.row").count(), 8);
  await ed.getByRole("button", { name: "Undo" }).click();
  assert.equal(await ed.locator(".list li.row").count(), 5);
  await ed.getByRole("button", { name: "Redo" }).click();
  assert.equal(await ed.locator(".list li.row").count(), 8);
  await ctx.close();
});

await check("stale schedule: review says nothing applied, offers start over", async () => {
  const { page, ctx } = await open(768, {}, "?stale=1");
  await openList(page);
  const ed = page.locator("nle-schedule-editor");
  await ed.locator(".list li.row").first().locator(".ctl.temp .btn").nth(1).click();
  await ed.getByRole("button", { name: /Review changes/ }).click();
  const rv = ed.locator("dialog[data-name=review]");
  await rv.getByRole("button", { name: /Start over/ }).waitFor();
  assert.match(await rv.innerText(), /Nothing was applied or sent/);
  await ctx.close();
});

await check("non-admin: read-only, no edit controls, days don't open", async () => {
  const { page, ctx } = await open(360, {}, "?admin=0");
  const c = card(page);
  assert.equal(await c.locator(".insp").evaluate((e) => e.inert), true, "week view: the day's inspector must be inert");
  assert.equal(await c.locator(".bar").isVisible(), false);
  assert.equal(await c.locator(".row").first().getAttribute("aria-disabled"), "true");
  await c.locator(".row").nth(2).click();
  await page.waitForTimeout(400);
  assert.equal(await c.locator(".handles .h[tabindex='0']").count(), 0);
  await ctx.close();
});

await check("override: live target differs from the schedule", async () => {
  const { page, ctx } = await open(360, {}, "?override=1");
  const c = card(page);
  assert.equal(await c.locator(".mode .mt").innerText(), "Manual override");
  assert.equal(await c.locator(".tgt b").innerText(), "23.0°");
  assert.match(await c.locator(".until").innerText(), /schedule \d/);
  await page.waitForTimeout(700);
  await page.screenshot({ path: join(shots, "override-360.png") });
  await ctx.close();
});

await check("stale schedule: inline preview says nothing applied, start over reloads", async () => {
  const { page, ctx } = await open(768, {}, "?stale=1");
  const c = card(page);
  await c.locator(".row").nth(1).click();
  await page.waitForFunction(() => { const k = window.__ctl; return k.em && k.morph.x > 0.98 && k.sr.querySelectorAll(".handles .h[tabindex='0']").length >= 5; });
  await c.locator(".handles .h[tabindex='0']").first().focus();
  await page.keyboard.press("ArrowUp");
  await c.locator(".bar .prevw").click();
  await c.locator(".sheet .over").waitFor();
  assert.match(await c.locator(".sheet").innerText(), /Nothing was applied or sent/);
  await c.locator(".sheet .over").click();
  await page.waitForTimeout(300);
  assert.match(await c.locator(".bar .count").innerText(), /All saved/);
  await ctx.close();
});

await check("dark theme follows HA variables", async () => {
  const { page, ctx, errors } = await open(360, {}, "?theme=dark");
  const bg = await card(page).locator(".card").evaluate((e) => getComputedStyle(e).backgroundColor);
  assert.equal(bg, "rgb(28, 29, 32)");
  await page.waitForTimeout(700);
  await page.screenshot({ path: join(shots, "glance-360-dark.png"), fullPage: true });
  await card(page).locator(".row").nth(1).click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: join(shots, "day-360-dark.png") });
  assert.deepEqual(errors, []);
  await ctx.close();
});

await check("reduced motion: no transitions, no editor pop animation", async () => {
  const { page, ctx } = await open(360, { reducedMotion: "reduce" });
  assert.equal(await card(page).locator(".arcs circle").first().evaluate((e) => getComputedStyle(e).transitionDuration), "0s");
  await openList(page);
  const d = page.locator("nle-schedule-editor dialog[data-name=main]");
  assert.equal(await d.evaluate((e) => getComputedStyle(e).animationDuration), "0s");
  await ctx.close();
});

await check("Escape closes the editor and returns focus to the opener", async () => {
  const { page, ctx } = await open(768);
  await ringLoaded(page);
  await card(page).locator(".dial").click();
  await dayOpen(page);
  const btn = card(page).locator(".insp .list");
  await btn.focus(); await page.keyboard.press("Enter");
  await page.locator("nle-schedule-editor dialog[data-name=main]").waitFor({ state: "visible" });
  await page.keyboard.press("Escape");
  await page.locator("nle-schedule-editor dialog[data-name=main]").waitFor({ state: "hidden" });
  assert.equal(await page.evaluate(() => window.__ctl.sr.activeElement?.getAttribute("aria-label")), "Edit as a list");
  await ctx.close();
});

await check("list editor is locked while inline changes are pending", async () => {
  const { page, ctx } = await open(768);
  const c = card(page);
  await c.locator(".row").nth(1).click();
  await page.waitForFunction(() => { const k = window.__ctl; return k.em && k.morph.x > 0.98 && k.sr.querySelectorAll(".handles .h[tabindex='0']").length >= 5; });
  await c.locator(".handles .h[tabindex='0']").first().focus();
  await page.keyboard.press("ArrowUp");
  assert.equal(await c.locator(".insp .list").isDisabled(), true);
  await ctx.close();
});


// ---------- the ring ----------
// Touch through CDP so hold, slide and scroll are real touch sequences.
async function touch(page) {
  const cdp = await page.context().newCDPSession(page);
  const send = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
  return { down: (x, y) => send("touchStart", x, y), move: (x, y) => send("touchMove", x, y), up: () => send("touchEnd") };
}
async function dialBox(page) {
  const b = await card(page).locator(".dial").boundingBox();
  return { cx: b.x + b.width / 2, cy: b.y + b.height / 2, r: b.width * 0.38 };
}
// the large dial the held ring grows into (its centre and ring radius in page px)
const bigBox = (page) => page.evaluate(() => { const r = window.__ctl.rg; return { cx: r.cx, cy: r.cy, r: 38 * r.px, open: !!r.zm }; });
const at = (d, hours, rr = 1) => { const a = (hours / 24) * 2 * Math.PI; return [d.cx + d.r * rr * Math.sin(a), d.cy - d.r * rr * Math.cos(a)]; };
const rg = (page) => page.evaluate(() => { const r = window.__ctl.rg; return { mode: r.mode, a: r.a.x, on: r.on.x, q: r.q }; });

await check("360px ring tap: week → today's chart → the point in effect now → deselect; from another day it glides to today", async () => {
  const { page, ctx, errors } = await open(360);
  const c = card(page);
  await ringLoaded(page);
  await c.locator(".dial").tap();
  await dayOpen(page);
  assert.equal(await page.evaluate(() => window.__ctl.active), 1);
  await page.waitForTimeout(300);
  await c.locator(".dial").tap();
  await page.waitForTimeout(300);
  // Tuesday 10:40: the 09:45 setpoint is in effect
  assert.match(await c.locator(".insp .tval").innerText(), /09:45/);
  await c.locator(".dial").tap();
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => window.__ctl.selected), null);
  await c.locator(".next").click();
  await c.locator(".next").click();
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => window.__ctl.active), 3);
  await c.locator(".dial").tap();
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(() => window.__ctl.active), 1);
  assert.equal(await page.evaluate(() => Math.round(window.__ctl.dayPos.x)), 1);
  assert.deepEqual(errors, []);
  await ctx.close();
});

await check("360px ring hold + slide: scrubs today, header shows that time, release springs home; no day opens", async () => {
  const { page, ctx, errors } = await open(360);
  const c = card(page);
  await ringLoaded(page);
  const d = await dialBox(page);
  const t = await touch(page);
  const [x0, y0] = at(d, 10.67);
  await t.down(x0, y0);
  await page.waitForTimeout(150);
  assert.equal((await rg(page)).mode, "pending");
  await page.waitForTimeout(250);
  assert.equal((await rg(page)).mode, "scrub");
  // the ring has grown into a large dial with the finger on its rim; trace it clockwise to 17:45
  const D = await bigBox(page);
  assert.ok(D.open && D.r > 70, `large dial: ${JSON.stringify(D)}`);
  for (let h = 10.67; h <= 17.75; h += 0.25) { const [x, y] = at(D, h); await t.move(x, y); await page.waitForTimeout(16); }
  const [x1, y1] = at(D, 17.75);
  await t.move(x1, y1);
  await page.waitForTimeout(250);
  assert.match(await c.locator(".scrub .sat").innerText(), /at 17:45/);
  assert.match(await c.locator(".scrub .span").innerText(), /17:45–22:00/);
  assert.equal(await c.locator(".dial .arcs circle.hot").count(), 1);
  await page.screenshot({ path: join(shots, "ring-scrub-360.png") });
  await t.up();
  await page.waitForTimeout(900);
  const s = await rg(page);
  assert.equal(s.mode, "idle");
  assert.ok(s.on < 0.01, `readout still shown ${s.on}`);
  assert.ok(Math.abs(s.a - 640 * 60) < 2, `dot not home: ${s.a}`);
  assert.equal(await page.evaluate(() => window.__ctl.mode), "week");
  assert.deepEqual(errors, []);
  await ctx.close();
});

await check("360px ring under 4x CPU throttle: a trembling hold still arms and stays armed (capture handover)", async () => {
  const { page, ctx } = await open(360);
  await ringLoaded(page);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const d = await dialBox(page);
  const t = await touch(page);
  const [x, y] = at(d, 0);
  await t.down(x, y);
  for (let i = 0; i < 20; i++) { await t.move(x + (i % 3) - 1, y + ((i * 7) % 5) - 2); await page.waitForTimeout(16); }
  await page.waitForTimeout(150);
  assert.equal((await rg(page)).mode, "scrub");
  const D = await bigBox(page);
  for (let h = 0; h <= 3; h += 0.25) { await t.move(...at(D, h)); await page.waitForTimeout(16); }
  assert.equal((await rg(page)).mode, "scrub");
  await t.up();
  await ctx.close();
});

await check("360px ring: a vertical scroll that starts on the ring scrolls the page, arms nothing", async () => {
  const { page, ctx, errors } = await open(360);
  await page.setViewportSize({ width: 360, height: 420 });
  await ringLoaded(page);
  const d = await dialBox(page);
  const t = await touch(page);
  await t.down(d.cx, d.cy + 20);
  for (let i = 1; i <= 12; i++) { await t.move(d.cx, d.cy + 20 - i * 12); await page.waitForTimeout(16); }
  await t.up();
  await page.waitForTimeout(500);
  const s = await rg(page);
  assert.equal(s.mode, "idle");
  assert.ok(s.on < 0.01);
  assert.ok(await page.evaluate(() => scrollY) > 40, "page did not scroll");
  assert.equal(await page.evaluate(() => window.__ctl.mode), "week");
  assert.deepEqual(errors, []);
  await ctx.close();
});

await check("768px ring keyboard: arrows look through the day, Escape returns, Enter opens today", async () => {
  const { page, ctx, errors } = await open(768);
  const c = card(page);
  await ringLoaded(page);
  assert.match(await c.locator("#ringdesc").textContent(), /^Today: .*until 03:30/);
  await c.locator(".dial").focus();
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(300);
  assert.match(await c.locator(".scrub .sat").innerText(), /at 10:45/);
  await page.keyboard.press("Shift+ArrowRight");
  await page.waitForTimeout(300);
  assert.match(await c.locator(".scrub .sat").innerText(), /at 11:45/);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);
  assert.equal((await rg(page)).mode, "idle");
  await page.keyboard.press("Enter");
  await dayOpen(page);
  assert.equal(await page.evaluate(() => window.__ctl.active), 1);
  assert.deepEqual(errors, []);
  await ctx.close();
});

await check("768px ring mouse drag scrubs at once", async () => {
  const { page, ctx } = await open(768);
  await ringLoaded(page);
  const d = await dialBox(page);
  const [x0, y0] = at(d, 10.67);
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  for (let h = 10.67; h >= 6; h -= 0.25) { const [x, y] = at(d, h); await page.mouse.move(x, y); }
  await page.mouse.move(...at(d, 6));
  await page.waitForTimeout(250); // the readout settles onto a resting pointer (smoothed against tremble)
  assert.equal((await rg(page)).mode, "scrub");
  assert.match(await card(page).locator(".scrub .sat").innerText(), /at 06:00/);
  await page.mouse.up();
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(() => window.__ctl.mode), "week", "a drag must not count as a tap");
  await ctx.close();
});

await check("360px read-only ring: tap explains the hold; hold still scrubs", async () => {
  const { page, ctx } = await open(360, {}, "?admin=0");
  const c = card(page);
  await ringLoaded(page);
  await c.locator(".dial").tap();
  await page.waitForTimeout(400);
  assert.match(await c.locator(".scrub .sat").innerText(), /Hold the ring/);
  assert.equal(await page.evaluate(() => window.__ctl.mode), "week");
  const d = await dialBox(page);
  const t = await touch(page);
  await t.down(...at(d, 10.67));
  await page.waitForTimeout(400);
  assert.equal((await rg(page)).mode, "scrub");
  await t.up();
  await ctx.close();
});

await check("reduced motion: the ring doesn't scale, the dot returns without a sweep", async () => {
  const { page, ctx } = await open(360, { reducedMotion: "reduce" });
  await ringLoaded(page);
  const d = await dialBox(page);
  const t = await touch(page);
  await t.down(...at(d, 10.67));
  await page.waitForTimeout(400);
  for (let h = 10.67; h <= 14; h += 0.25) { await t.move(...at(d, h, 1.5)); await page.waitForTimeout(16); }
  const sc = await card(page).locator(".dial svg").evaluate((e) => e.style.transform);
  assert.match(sc, /^(none|scale\(1(\.0+)?\))?$/); // motion writes an identity transform as "none"
  await t.up();
  await page.waitForTimeout(50);
  assert.ok(Math.abs((await rg(page)).a - 640 * 60) < 2);
  await ctx.close();
});

// ---------- the ring's hub: the heat grip ----------
// The card sits at the top of the test page; leave room above it for a slide up of several steps.
const roomAbove = (page) => page.evaluate(() => { document.body.style.paddingTop = "260px"; scrollTo(0, 0); });
const heat = (page) => page.evaluate(() => { const k = window.__ctl; const r = k.rg; return { mode: r.mode, q: r.h?.q ?? null, v0: r.h?.v0 ?? null, dirty: k.dirty(), t945: k.work[1].find((s) => s.time === 9.75 * 3600)?.temp }; });

await check("360px hub hold + slow slide up: steady 0.5 °C steps, release = one pending change, preview sends nothing", async () => {
  const { page, ctx, errors } = await open(360);
  const c = card(page);
  await ringLoaded(page);
  await page.waitForFunction(() => window.__ctl.em);
  await roomAbove(page);
  const d = await dialBox(page);
  const t = await touch(page);
  await t.down(d.cx, d.cy);
  await page.waitForTimeout(400);
  let s = await heat(page);
  assert.equal(s.mode, "heat");
  assert.equal(s.v0, 19.5); // Tuesday 10:40: the 09:45 setpoint (19.65 shown as 19.5)
  assert.equal(await c.locator(".hubv b").innerText(), "19.5°");
  // a slow slide, 1 px per frame: the value changes in single 0.5 steps, never skipping, one
  // step per 32 px of travel (the first after 0.7 of a step: a value changes well past half-way)
  const seen = [19.5], at = [];
  let y = d.cy;
  for (let i = 0; i < 130; i++) { y -= 1; await t.move(d.cx, y); await page.waitForTimeout(16); const q = (await heat(page)).q; if (q !== seen.at(-1)) { seen.push(q); at.push(d.cy - y); } }
  assert.deepEqual(seen, [19.5, 20, 20.5, 21, 21.5], `steps: ${seen}`);
  assert.ok(Math.abs(at[0] - 22.4) <= 3, `first step after ${at[0]} px`);
  for (let i = 1; i < at.length; i++) assert.ok(Math.abs(at[i] - at[i - 1] - 32) <= 3, `steps at ${at} px: not 32 px apart`);
  await page.screenshot({ path: join(shots, "ring-heat-360.png") });
  assert.match(await c.locator(".scrub .sat").innerText(), /^now 09:45–17:45/);
  await t.up();
  await page.waitForTimeout(200);
  s = await heat(page);
  assert.equal(s.mode, "idle");
  assert.equal(s.t945, 21.5);
  assert.ok(s.dirty);
  assert.match(await c.locator(".count").innerText(), /1\s*change/);
  assert.match(await c.locator(".notice").innerText(), /Heat to 21\.5° now, until 17:45[^]*Not sent yet/);
  assert.equal(await page.evaluate(() => window.__calls.length), 0, "releasing sent something");
  await c.locator(".prevw").click();
  await page.waitForFunction(() => window.__calls.length === 1);
  const call = await page.evaluate(() => window.__calls[0]);
  assert.equal(call.service, "preview_set_schedule");
  assert.deepEqual(call.service_data.changes.map((o) => o.op), ["set_temp"]);
  assert.deepEqual(errors, []);
  await ctx.close();
});

await check("360px hub: a resting, trembling finger never changes the value; cancel reverts", async () => {
  const { page, ctx } = await open(360);
  await ringLoaded(page);
  await page.waitForFunction(() => window.__ctl.em);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const d = await dialBox(page);
  const t = await touch(page);
  await t.down(d.cx, d.cy);
  for (let i = 0; i < 25; i++) { await t.move(d.cx + (i % 3) - 1, d.cy + ((i * 7) % 7) - 3); await page.waitForTimeout(16); }
  await page.waitForTimeout(200);
  for (let i = 0; i < 40; i++) { await t.move(d.cx + (i % 3) - 1, d.cy + ((i * 7) % 7) - 3); await page.waitForTimeout(16); }
  let s = await heat(page);
  assert.equal(s.mode, "heat");
  assert.equal(s.q, 19.5, "tremble changed the value");
  await t.up();
  await page.waitForTimeout(100);
  s = await heat(page);
  assert.ok(!s.dirty, "a still hold made a change");
  await ctx.close();
});

await check("360px hub: a vertical scroll that starts on the number scrolls the page, changes nothing", async () => {
  const { page, ctx, errors } = await open(360);
  await page.setViewportSize({ width: 360, height: 420 });
  await ringLoaded(page);
  const d = await dialBox(page);
  const t = await touch(page);
  await t.down(d.cx, d.cy);
  for (let i = 1; i <= 12; i++) { await t.move(d.cx, d.cy - i * 12); await page.waitForTimeout(16); }
  await t.up();
  await page.waitForTimeout(400);
  const s = await heat(page);
  assert.equal(s.mode, "idle");
  assert.ok(!s.dirty);
  assert.ok(await page.evaluate(() => scrollY) > 40, "page did not scroll");
  assert.deepEqual(errors, []);
  await ctx.close();
});

await check("360px hub: grabbing again while the last change is on show continues from the new value", async () => {
  const { page, ctx } = await open(360);
  await ringLoaded(page);
  await page.waitForFunction(() => window.__ctl.em);
  const d = await dialBox(page);
  const t = await touch(page);
  await t.down(d.cx, d.cy);
  await page.waitForTimeout(400);
  for (let i = 1; i <= 20; i++) { await t.move(d.cx, d.cy + i * 3); await page.waitForTimeout(16); }
  await t.up();
  await page.waitForTimeout(300);
  assert.equal((await heat(page)).t945, 18.5);
  await t.down(d.cx, d.cy);
  await page.waitForTimeout(400);
  const s = await heat(page);
  assert.equal(s.mode, "heat");
  assert.equal(s.v0, 18.5);
  await t.up();
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => window.__ctl.undoStack.length), 1);
  await ctx.close();
});

await check("768px heat by keyboard: ↑ on the dial warms now; after →, ↓ cools the period at the dot; the range does it for screen readers", async () => {
  const { page, ctx, errors } = await open(768);
  const c = card(page);
  await ringLoaded(page);
  await c.locator(".dial").focus();
  await page.keyboard.press("ArrowUp");
  await page.waitForTimeout(100);
  assert.equal((await heat(page)).t945, 20);
  for (let i = 0; i < 29; i++) await page.keyboard.press("ArrowRight"); // 10:40 → 10:45 → 17:45
  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(() => window.__ctl.work[1].find((s) => s.time === 17.75 * 3600).temp), 21.5);
  assert.match(await c.locator(".sr").innerText(), /17:45 to 22:00: heat to 21\.5°/);
  await page.keyboard.press("Escape");
  const rng = c.locator(".heatnow");
  assert.match(await rng.getAttribute("aria-valuetext"), /^20\.0°, from 09:45 until 17:45/);
  await rng.focus();
  assert.ok(await c.locator(".dial.kf").count(), "no focus ring on the dial");
  await page.keyboard.press("ArrowUp");
  await page.waitForTimeout(100);
  assert.equal((await heat(page)).t945, 20.5);
  assert.deepEqual(errors, []);
  await ctx.close();
});

// ---------- the held dial grows ----------
const zoomState = (page) => page.evaluate(() => { const k = window.__ctl; const z = k.sr.querySelector(".zoom"); const b = k.sr.querySelector(".zr")?.getBoundingClientRect(); return { open: !!z?.matches(":popover-open"), b: b && { x: b.x, y: b.y, w: b.width, h: b.height }, vw: innerWidth, vh: innerHeight, dial: k.sr.querySelector(".dial").style.opacity }; });

await check("360px ring hold: the dial grows large with the finger on its rim, shrinks back on release", async () => {
  const { page, ctx, errors } = await open(360);
  await ringLoaded(page);
  const d = await dialBox(page);
  const t = await touch(page);
  const [x0, y0] = at(d, 10.67);
  await t.down(x0, y0);
  await page.waitForTimeout(150);
  assert.equal((await zoomState(page)).open, false, "grew before the hold");
  await page.waitForTimeout(800);
  const z = await zoomState(page);
  assert.ok(z.open, "not grown");
  assert.ok(z.b.w >= 200 && z.b.w <= 300, `size ${z.b.w}`);
  assert.ok(z.b.x >= 0 && z.b.y >= 0 && z.b.x + z.b.w <= z.vw && z.b.y + z.b.h <= z.vh, `off screen ${JSON.stringify(z)}`);
  const D = await bigBox(page);
  // on its rim where the dot is, unless the screen edge pushed it (the ring here is near the top)
  const off = Math.abs(Math.hypot(x0 - D.cx, y0 - D.cy) - D.r);
  assert.ok(off < D.r * 0.35, `finger ${off.toFixed(1)} px off the large rim`);
  await page.screenshot({ path: join(shots, "ring-zoom-scrub-360.png") });
  await t.up();
  await page.waitForTimeout(900);
  const z2 = await zoomState(page);
  assert.equal(z2.open, false, "still grown");
  assert.equal(z2.dial, "");
  assert.deepEqual(errors, []);
  await ctx.close();
});

await check("360px hub hold: the large dial sits clear of the thumb and shows the value big", async () => {
  const { page, ctx, errors } = await open(360);
  const c = card(page);
  await ringLoaded(page);
  await page.waitForFunction(() => window.__ctl.em);
  await roomAbove(page);
  const d = await dialBox(page);
  const t = await touch(page);
  await t.down(d.cx, d.cy);
  await page.waitForTimeout(900);
  const z = await zoomState(page);
  assert.ok(z.open, "not grown");
  const inside = d.cx > z.b.x - 20 && d.cx < z.b.x + z.b.w + 20 && d.cy > z.b.y - 20 && d.cy < z.b.y + z.b.h + 20;
  assert.ok(!inside, `the large dial is under the thumb ${JSON.stringify(z.b)}`);
  assert.equal(await c.locator(".zt").innerText(), "19.5°");
  let y = d.cy;
  for (let i = 0; i < 60; i++) { y -= 1; await t.move(d.cx, y); await page.waitForTimeout(16); }
  await page.waitForTimeout(100);
  assert.equal(await c.locator(".zt").innerText(), "20.5°");
  await page.screenshot({ path: join(shots, "ring-zoom-heat-360.png") });
  await t.up();
  await page.waitForTimeout(900);
  assert.equal((await zoomState(page)).open, false);
  assert.deepEqual(errors, []);
  await ctx.close();
});

await check("360px hub release: the large dial goes back into the header, the header returns, then the change is announced", async () => {
  const { page, ctx, errors } = await open(360);
  const c = card(page);
  await ringLoaded(page);
  await page.waitForFunction(() => window.__ctl.em);
  await roomAbove(page);
  const d = await dialBox(page);
  const t = await touch(page);
  await t.down(d.cx, d.cy);
  await page.waitForTimeout(700);
  for (let i = 1; i <= 30; i++) { await t.move(d.cx, d.cy - i * 2); await page.waitForTimeout(16); }
  const held = await zoomState(page);
  assert.ok(held.open && held.dial === "0", "large dial not out, or the header dial still shows");
  assert.equal(await c.locator(".notice").count(), 0, "announced before release");
  // follow the large dial's centre for a few frames after the finger lifts
  await page.evaluate(() => { window.__trail = []; const k = window.__ctl; const f = () => { const z = k.sr.querySelector(".zr"); if (!z) return; const b = z.getBoundingClientRect(); window.__trail.push({ x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width }); requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await t.up();
  await page.waitForTimeout(900);
  const trail = await page.evaluate(() => window.__trail);
  const dist = trail.map((p) => Math.hypot(p.x - d.cx, p.y - d.cy));
  assert.ok(trail.length >= 4, `only ${trail.length} frames of the way back`);
  assert.ok(dist.at(-1) < dist[0] * 0.25 && trail.at(-1).w < trail[0].w * 0.6, `did not go back into the header: ${JSON.stringify(trail.at(-1))}`);
  for (let i = 1; i < dist.length; i++) assert.ok(dist[i] <= dist[i - 1] + 6, "the way back jumps away");
  const z = await zoomState(page);
  assert.equal(z.open, false, "still over the page");
  assert.equal(z.dial, "", "the header dial did not come back");
  assert.equal(await c.locator(".scrub").evaluate((e) => getComputedStyle(e).visibility), "hidden", "the readout still covers the header");
  assert.equal(await c.locator(".mode").evaluate((e) => getComputedStyle(e).opacity), "1");
  const n = c.locator(".notice");
  assert.match(await n.innerText(), /Heat to 20\.5° now, until 17:45[^]*Not sent yet/);
  assert.equal(await page.evaluate(() => window.__calls.length), 0, "releasing sent something");
  // the notice's Preview previews (sends nothing); Undo takes the change back and the notice goes
  await n.getByRole("button", { name: "Preview" }).click();
  await page.waitForFunction(() => window.__calls.length === 1);
  assert.equal(await page.evaluate(() => window.__calls[0].service), "preview_set_schedule");
  await c.locator(".sheet .done").click();
  await page.waitForTimeout(400);
  await n.getByRole("button", { name: "Undo" }).click();
  await page.waitForTimeout(700);
  assert.equal(await c.locator(".notice").count(), 0, "the notice stayed after Undo");
  assert.ok(!(await heat(page)).dirty);
  assert.deepEqual(errors, []);
  await ctx.close();
});

await check("360px hub release under reduced motion: no growth or sweep back, the notice still shows", async () => {
  const { page, ctx, errors } = await open(360, { reducedMotion: "reduce" });
  const c = card(page);
  await ringLoaded(page);
  await page.waitForFunction(() => window.__ctl.em);
  await roomAbove(page);
  const d = await dialBox(page);
  const t = await touch(page);
  await t.down(d.cx, d.cy);
  await page.waitForTimeout(500);
  for (let i = 1; i <= 30; i++) { await t.move(d.cx, d.cy - i * 2); await page.waitForTimeout(16); }
  await t.up();
  await page.waitForTimeout(600);
  assert.equal((await zoomState(page)).open, false);
  assert.match(await c.locator(".notice").innerText(), /Heat to 20\.5°/);
  assert.deepEqual(errors, []);
  await ctx.close();
});

await check("768px mouse drag: the dial does not grow", async () => {
  const { page, ctx } = await open(768);
  await ringLoaded(page);
  const d = await dialBox(page);
  await page.mouse.move(...at(d, 3));
  await page.mouse.down();
  await page.mouse.move(...at(d, 6), { steps: 5 });
  await page.waitForTimeout(300);
  assert.equal((await zoomState(page)).open, false);
  await page.mouse.up();
  await ctx.close();
});

await check("360px read-only hub: holding the number scrubs time; no heat control", async () => {
  const { page, ctx } = await open(360, {}, "?admin=0");
  const c = card(page);
  await ringLoaded(page);
  assert.ok(await c.locator(".heatnow").evaluate((e) => e.hidden));
  const d = await dialBox(page);
  const t = await touch(page);
  await t.down(d.cx, d.cy - 20);
  await page.waitForTimeout(400);
  assert.equal((await rg(page)).mode, "scrub");
  await t.up();
  await ctx.close();
});

await browser.close();
server.close();
for (const r of results) console.log(r.join("  "));
const failed = results.filter((r) => r[0] === "FAIL").length;
console.log(`${results.length - failed}/${results.length} passed; screenshots in ${shots}`);
process.exit(failed ? 1 : 0);
