// Feel and input measurements for the ring's "today" panel, on the built prototype (../index.html).
// Usage (from frontend/): node ../docs/card/design-v5/access/measure/measure.mjs
// Chromium: 4x CPU throttle, phone viewport, touch via CDP. WebKit: same flows, mouse/tap only (no CDP).
import { createRequire } from "node:module";
import { join } from "node:path";
import { writeFileSync, existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
const here = import.meta.dirname;
const { chromium, webkit } = createRequire(join(here, "../../../../../frontend/package.json"))("playwright-core");
const url = "file://" + join(here, "../index.html");
const cache = join(homedir(), "Library/Caches/ms-playwright");
const dir = existsSync(cache) ? readdirSync(cache).filter((d) => /^chromium-\d+$/.test(d)).sort().at(-1) : undefined;
const exe = dir && join(cache, dir, "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing");
const out = {};

const stats = (d) => {
  if (!d.length) return { frames: 0 };
  const s = [...d].sort((a, b) => a - b);
  return { frames: d.length, meanMs: +(d.reduce((a, b) => a + b, 0) / d.length).toFixed(2), p95Ms: +s[Math.floor(s.length * 0.95)].toFixed(2), maxMs: +s.at(-1).toFixed(2), over20ms: d.filter((x) => x > 20).length };
};
// per-frame record: rAF delta + the panel's scale (from its transform) to check continuity
const recorder = () => {
  window.__rec = { d: [], s: [], on: false, last: 0, loaf: 0 };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (window.__rec.on) window.__rec.loaf++; }).observe({ type: "long-animation-frame", buffered: false }); } catch {}
  const tick = (t) => {
    const r = window.__rec;
    if (r.on) {
      if (r.last) r.d.push(t - r.last);
      const p = document.querySelector("nle-schedule-card").shadowRoot.querySelector(".tday");
      const m = p && /scale\(([\d.]+)\)/.exec(p.style.transform);
      r.s.push(m && getComputedStyle(p).visibility === "visible" ? +m[1] : null);
    }
    r.last = t;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};
const start = (page) => page.evaluate(() => { Object.assign(window.__rec, { d: [], s: [], on: true, last: 0, loaf: 0 }); });
const stop = (page) => page.evaluate(() => { window.__rec.on = false; return { d: window.__rec.d, s: window.__rec.s, loaf: window.__rec.loaf }; });
const state = (page) => page.evaluate(() => { const r = document.querySelector("nle-schedule-card").shadowRoot; const p = r.querySelector(".tday");
  return { vis: p ? getComputedStyle(p).visibility : "none", pinned: r.querySelector(".dial").getAttribute("aria-expanded") === "true", peek: !!p?.classList.contains("peek") }; });
// biggest frame-to-frame change in scale relative to the step before (a jump shows up as a spike)
const jerk = (s) => { let m = 0; const v = s.filter((x) => x != null); for (let i = 2; i < v.length; i++) m = Math.max(m, Math.abs((v[i] - v[i - 1]) - (v[i - 1] - v[i - 2]))); return +m.toFixed(4); };

async function run(name, browserType, opts) {
  const browser = await browserType.launch(opts.launch ?? {});
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: name === "chromium", reducedMotion: opts.reduced ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  const reqs = [];
  page.on("request", (r) => !r.url().startsWith("file:") && !r.url().startsWith("data:") && reqs.push(r.url()));
  await page.addInitScript(recorder);
  await page.goto(url);
  await page.waitForFunction(() => document.querySelector("nle-schedule-card")?.shadowRoot.querySelector(".tday"), null, { timeout: 10000 });
  const cdp = name === "chromium" ? await ctx.newCDPSession(page) : null;
  if (cdp && opts.throttle) await cdp.send("Emulation.setCPUThrottlingRate", { rate: opts.throttle });
  const ring = await page.locator("nle-schedule-card .dial").boundingBox();
  const cx = ring.x + ring.width / 2, cy = ring.y + ring.height / 2;
  const touch = async (type, pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y]) => ({ x, y })) });
  const R = { requests: reqs };
  const settle = () => page.waitForTimeout(700);

  // 1. tap → pinned open, then close (Escape)
  await start(page); await page.touchscreen.tap(cx, cy); await settle(); let r = await stop(page);
  R.tapOpen = { ...stats(r.d), loaf: r.loaf, jerk: jerk(r.s), state: await state(page) };
  await start(page); await page.keyboard.press("Escape"); await settle(); r = await stop(page);
  R.close = { ...stats(r.d), loaf: r.loaf, jerk: jerk(r.s), state: await state(page) };

  // 2. interrupted: open, close at 90 ms, reopen at 180 ms (keyboard, so timing is exact)
  await page.locator("nle-schedule-card .dial").focus();
  await start(page);
  await page.keyboard.press("Enter"); await page.waitForTimeout(90);
  await page.keyboard.press("Escape"); await page.waitForTimeout(90);
  await page.keyboard.press("Enter"); await settle(); r = await stop(page);
  R.interrupted = { ...stats(r.d), loaf: r.loaf, jerk: jerk(r.s), scaleTrace: r.s.filter((x) => x != null).map((x) => +x.toFixed(3)), state: await state(page) };
  await page.keyboard.press("Escape"); await settle();

  if (cdp) {
    // 3. hold (still finger) → peek while held, closes on release, never pins
    await start(page); await touch("touchStart", [[cx, cy]]); await page.waitForTimeout(600);
    const during = await state(page);
    await touch("touchEnd", []); await settle(); r = await stop(page);
    R.holdPeek = { ...stats(r.d), loaf: r.loaf, during, after: await state(page) };
    // 4. hold with a trembling finger (±4 px every 30 ms)
    await touch("touchStart", [[cx, cy]]);
    for (let i = 0; i < 15; i++) { await page.waitForTimeout(30); await touch("touchMove", [[cx + (i % 2 ? 4 : -4), cy + (i % 3) - 1]]); }
    R.trembleHold = { during: await state(page) }; await touch("touchEnd", []); await settle(); R.trembleHold.after = await state(page);
    // 5. vertical scroll that starts on the ring
    await touch("touchStart", [[cx, cy]]);
    for (let i = 1; i <= 12; i++) { await page.waitForTimeout(16); await touch("touchMove", [[cx, cy - i * 8]]); }
    await page.waitForTimeout(500); R.scrollFromRing = { during: await state(page), pageScrolledPx: await page.evaluate(() => scrollY) }; await touch("touchEnd", []); await settle(); R.scrollFromRing.after = await state(page);
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(200);
    // 6. quick tap with a 5 px wobble (a real finger) → still a tap
    await touch("touchStart", [[cx, cy]]); await page.waitForTimeout(60); await touch("touchMove", [[cx + 5, cy + 2]]); await page.waitForTimeout(60); await touch("touchEnd", []);
    await settle(); R.wobblyTap = await state(page); await page.keyboard.press("Escape"); await settle();
    // 7. 250 ms press (under the 320 ms hold) → a tap, so it pins
    await touch("touchStart", [[cx, cy]]); await page.waitForTimeout(250); await touch("touchEnd", []);
    await settle(); R.press250 = await state(page); await page.keyboard.press("Escape"); await settle();
  } else {
    // WebKit: hold with the mouse (same pointer code path; touch hold needs CDP)
    await page.mouse.move(cx, cy); await page.mouse.down(); await page.waitForTimeout(600);
    const during = await state(page); await page.mouse.up(); await settle();
    R.mouseHoldPeek = { during, after: await state(page) };
    await page.mouse.move(cx, cy); await page.mouse.down(); await page.waitForTimeout(600); await page.mouse.move(cx + 200, cy + 300); await page.mouse.up(); await settle();
    R.mouseHoldReleaseOutside = await state(page);
  }
  await browser.close();
  return R;
}

out.chromium_4xCPU = await run("chromium", chromium, { launch: exe && existsSync(exe) ? { executablePath: exe } : {}, throttle: 4 });
out.chromium_reducedMotion = await run("chromium", chromium, { launch: exe && existsSync(exe) ? { executablePath: exe } : {}, throttle: 4, reduced: true });
out.webkit = await run("webkit", webkit, {});
writeFileSync(join(here, "results.json"), JSON.stringify(out, null, 1));
for (const [k, v] of Object.entries(out)) {
  console.log(`\n== ${k}`);
  for (const [n, x] of Object.entries(v)) console.log(n.padEnd(24), JSON.stringify(n === "interrupted" ? { ...x, scaleTrace: undefined } : x));
}
