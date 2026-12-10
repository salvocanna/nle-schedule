// Frame-sequence capture for the motion prototype. Animations are paused and seeked, so frames are
// deterministic. Usage (from this folder):  python3 -m http.server 8765 &  node capture.mjs
//   PW=/path/to/frontend/node_modules/playwright-core/index.mjs to override the import.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const pw = await import(process.env.PW ?? "../../../../../frontend/node_modules/playwright-core/index.mjs");
const exe = `${process.env.HOME}/Library/Caches/ms-playwright/chromium-1228/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const BASE = process.env.URL ?? "http://localhost:8765/index.html";
const OUT = new URL("./shots/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const browser = await pw.chromium.launch({ executablePath: exe });
const settle = (p) => p.waitForTimeout(1600);

async function page(vp, dark = false) {
  const p = await browser.newPage({ viewport: vp, deviceScaleFactor: 2 });
  await p.goto(BASE);
  if (dark) await p.click("#dark");
  return p;
}
// Mark existing animations, run the action, pause the new ones, and shoot at each time.
async function frames(p, name, action, times) {
  await p.evaluate(() => (window.__old = new Set(__all())));
  await action();
  await p.evaluate(() => __all().forEach((a) => !__old.has(a) && a.pause()));
  const durations = await p.evaluate(() => __all().filter((a) => !__old.has(a))
    .map((a) => Math.round(a.effect.getComputedTiming().endTime)));
  const shots = [];
  for (const t of times) {
    await p.evaluate((ms) => __all().forEach((a) => { if (!__old.has(a)) a.currentTime = ms; }), t);
    shots.push({ t, png: (await p.screenshot()).toString("base64") });
  }
  await p.evaluate(() => __all().forEach((a) => !__old.has(a) && a.play()));
  await settle(p);
  console.log(`${name}: ${durations.length} animations, longest ${Math.max(0, ...durations)} ms`);
  return { name, shots };
}
async function sheet(seq, vp, cols) {
  const p = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  const w = Math.floor((1600 - 24 - (cols - 1) * 12) / cols);
  await p.setContent(`<body style="margin:0;padding:12px;background:#222;font:600 15px system-ui;color:#ddd">
    <div style="margin-bottom:8px">${seq.name}</div>
    <div style="display:grid;grid-template-columns:repeat(${cols},${w}px);gap:12px">
    ${seq.shots.map((s) => `<figure style="margin:0"><img style="width:${w}px;display:block;border-radius:6px" src="data:image/png;base64,${s.png}"><figcaption>t = ${s.t} ms</figcaption></figure>`).join("")}
    </div></body>`);
  await p.locator("body").screenshot({ path: `${OUT}${seq.name}.png` });
  await p.close();
}

const M = { width: 390, height: 844 }, D = { width: 1280, height: 800 };

// 1. Container transform, phone: expanded "Today" block -> full-screen editor.
let p = await page(M);
await p.click("li.day[data-day='2'] .row"); await settle(p);
await sheet(await frames(p, "1-open-phone", () => p.click("li.day[data-day='2'] .edit"), [0, 40, 80, 120, 170, 240, 340, 600]), M, 8);
// 1b. Switch to Friday inside the editor, then close: the editor shrinks into FRIDAY's row.
await p.click(".pill[data-day='4']"); await settle(p);
await sheet(await frames(p, "1b-close-into-other-day-phone", () => p.click(".close"), [0, 60, 120, 180, 240, 320, 420, 600]), M, 8);
await p.close();

// 1c. Interruption: close at 140 ms into the open. The spring reverses with its velocity, no snap.
p = await page(M);
await p.click("li.day[data-day='2'] .row"); await settle(p);
await p.evaluate(() => (window.__old = new Set(__all())));
await p.click("li.day[data-day='2'] .edit");
await p.evaluate(() => __all().forEach((a) => { if (!__old.has(a)) { a.pause(); a.currentTime = 140; } }));
const mid = (await p.screenshot()).toString("base64");
const seq = await frames(p, "1c-interrupt-phone", () => p.click(".close"), [0, 60, 120, 200, 300, 450]);
seq.shots.unshift({ t: "open@140 (tap ✕ here)", png: mid });
await sheet(seq, M, 7);
await p.close();

// 1d. Desktop: the same container transform into a centred dialog.
p = await page(D);
await p.click("li.day[data-day='3'] .row"); await settle(p);
await sheet(await frames(p, "1d-open-desktop", () => p.click("li.day[data-day='3'] .edit"), [0, 60, 120, 200, 300, 600]), D, 3);
await p.close();

// 2. Layout animations inside the editor (phone).
p = await page(M);
await p.click("li.day[data-day='2'] .row"); await settle(p);
await p.click("li.day[data-day='2'] .edit"); await settle(p);
const row = (i) => `ol.list > li:not([data-ghost]):nth-child(${i})`;
await sheet(await frames(p, "2a-delete-phone", () => p.click(`${row(2)} [data-op=del]`), [0, 50, 100, 160, 240, 400]), M, 6);
await p.click(".undo"); await settle(p);
for (let i = 0; i < 6; i++) await p.click(`${row(3)} [data-op='t+']`); // 12:00 -> 13:30
await settle(p);
await sheet(await frames(p, "2b-reorder-phone", () => p.click(`${row(3)} [data-op='t+']`), [0, 50, 100, 160, 240, 400]), M, 6);
await sheet(await frames(p, "2c-add-phone", () => p.click(".add"), [0, 60, 120, 200, 300, 500]), M, 6);
await sheet(await frames(p, "2d-day-switch-phone", () => p.click(".pill[data-day='5']"), [0, 40, 90, 150, 230, 400]), M, 6);
await p.close();

// 3. Expand in place (glance card) and a dark-theme still.
p = await page(M, true);
await sheet(await frames(p, "3-expand-dark-phone", () => p.click("li.day[data-day='3'] .row"), [0, 60, 120, 200, 300, 500]), M, 6);
await p.click("li.day[data-day='3'] .edit"); await settle(p);
await p.screenshot({ path: `${OUT}editor-dark-phone.png` });
await p.close();

await browser.close();
