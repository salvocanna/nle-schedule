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
const noHScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const card = (page) => page.locator("nle-schedule-card");

for (const w of [280, 360, 768, 1280]) {
  await check(`${w}px glance: renders, today first, no horizontal scroll`, async () => {
    const { page, ctx, errors } = await open(w);
    const days = await card(page).locator(".row .name").allTextContents();
    assert.deepEqual(days.slice(0, 3), ["Today", "Tomorrow", "Thursday"]);
    assert.equal(days.length, 7);
    assert.match(await card(page).locator(".now").innerText(), /until/);
    assert.ok(await noHScroll(page), "horizontal scroll");
    const ribbonVisible = await card(page).locator(".ribbon").first().isVisible();
    assert.equal(ribbonVisible, w >= 320, `ribbon visible=${ribbonVisible}`);
    await card(page).locator(".row").first().click();
    await page.waitForTimeout(300);
    assert.equal(await card(page).locator(".row").first().getAttribute("aria-expanded"), "true");
    await page.screenshot({ path: join(shots, `glance-${w}.png`), fullPage: true });
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  await check(`${w}px editor: list edit → review shows diff, request, nothing sent`, async () => {
    const { page, ctx, errors } = await open(w);
    await card(page).locator("header .btn").click();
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
  await card(page).locator("header .btn").click();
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
  await card(page).locator("header .btn").click();
  const ed = page.locator("nle-schedule-editor");
  await ed.locator(".timeline").waitFor({ state: "visible" });
  assert.ok(await ed.locator(".list").isVisible());
  await ctx.close();
});

await check("copy day, undo, redo", async () => {
  const { page, ctx } = await open(768);
  await card(page).locator("header .btn").click();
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
  await card(page).locator("header .btn").click();
  const ed = page.locator("nle-schedule-editor");
  await ed.locator(".list li.row").first().locator(".ctl.temp .btn").nth(1).click();
  await ed.getByRole("button", { name: /Review changes/ }).click();
  const rv = ed.locator("dialog[data-name=review]");
  await rv.getByRole("button", { name: /Start over/ }).waitFor();
  assert.match(await rv.innerText(), /Nothing was applied or sent/);
  await ctx.close();
});

await check("non-admin: no edit controls", async () => {
  const { page, ctx } = await open(360, {}, "?admin=0");
  assert.equal(await card(page).getByRole("button", { name: /Edit/ }).count(), 0);
  await ctx.close();
});

await check("override badge when live target differs", async () => {
  const { page, ctx } = await open(360, {}, "?override=1");
  assert.match(await card(page).locator(".badge").innerText(), /Override: 23°/);
  await page.screenshot({ path: join(shots, "override-360.png") });
  await ctx.close();
});

await check("reduced motion: no transitions, no editor pop animation", async () => {
  const { page, ctx } = await open(360, { reducedMotion: "reduce" });
  assert.equal(await card(page).locator(".chev").first().evaluate((e) => getComputedStyle(e).transitionDuration), "0s");
  await card(page).locator("header .btn").click();
  const d = page.locator("nle-schedule-editor dialog[data-name=main]");
  assert.equal(await d.evaluate((e) => getComputedStyle(e).animationDuration), "0s");
  await ctx.close();
});

await check("Escape closes the editor and returns focus to the opener", async () => {
  const { page, ctx } = await open(768);
  const btn = card(page).locator("header .btn");
  await btn.focus(); await page.keyboard.press("Enter");
  await page.locator("nle-schedule-editor dialog[data-name=main]").waitFor({ state: "visible" });
  await page.keyboard.press("Escape");
  await page.locator("nle-schedule-editor dialog[data-name=main]").waitFor({ state: "hidden" });
  assert.equal(await page.evaluate(() => document.querySelector("nle-schedule-card").shadowRoot.activeElement?.textContent?.trim()), "Edit");
  await ctx.close();
});

await browser.close();
server.close();
for (const r of results) console.log(r.join("  "));
const failed = results.filter((r) => r[0] === "FAIL").length;
console.log(`${results.length - failed}/${results.length} passed; screenshots in ${shots}`);
process.exit(failed ? 1 : 0);
