// Load-time cost of a built card on a throttled phone profile: Chromium, CPU slowed 4x,
// 360x800 @2x touch, Europe/London, clock fixed at Tue 2026-12-08 10:40.
//
// Usage: node perf/load.mjs <builtDir> [--runs 7] [--json out.json] [--settle 3000]
//                           [--glance "<js predicate>"] [--trace-dir dir]
//   builtDir     folder holding nle-schedule-card.js (+ chunks/), served at the integration's URL
//   --settle     ms to keep recording after first render, so idle-loaded chunks are counted
//   --glance     page expression that turns true once the card shows its glance
//   --trace-dir  also save each run's raw trace (opens in DevTools > Performance)
//
// Every run is a fresh browser context with a cold cache, traced from navigation start.
// Script cost, per card file, from that trace:
//   parse+compile = v8.parseOnBackground (streamed parse, worker thread, carries the url)
//                 + v8.compileModule (main-thread module compile, carries the url)
//                 + lazy function compiles on the main thread (outermost V8.CompileCode and
//                   friends; no url, so they go to the card file on the sampled JS stack at
//                   that moment, else to the one running right after)
//   evaluate      = main-thread time whose sampled JS stack (disabled-by-default-v8.cpu_profiler)
//                   holds a card frame, charged to the innermost card file, minus the compiles
//                   above. Sampling rather than EvaluateScript/FunctionCall events because the
//                   card also runs from microtasks and from the harness's own calls, which
//                   carry no card url. Includes DOM/builtin work the card calls; excludes
//                   style, layout and paint.
// Up front = the entry and its static imports; lazy = every other card file loaded in the run.
// All timings are taken under tracing, so compare builds with this script, not with field data.
import { build } from "esbuild";
import { createServer } from "node:http";
import { readFile, writeFile, mkdir, mkdtemp, rm } from "node:fs/promises";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { extname, join, posix, resolve } from "node:path";
import { homedir, tmpdir } from "node:os";
import { parseArgs } from "node:util";
import { chromium } from "playwright-core";

const USAGE = "usage: node perf/load.mjs <builtDir> [--runs 7] [--json out.json] [--settle 3000] [--glance <expr>] [--trace-dir dir]";
const { values: opt, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    runs: { type: "string", default: "7" }, json: { type: "string" }, settle: { type: "string", default: "3000" },
    glance: { type: "string", default: `document.querySelector("nle-schedule-card")?.shadowRoot?.querySelectorAll(".card .row").length === 7` },
    "trace-dir": { type: "string" },
  },
});
if (positionals.length !== 1) { console.error(USAGE); process.exit(2); }
const builtDir = resolve(positionals[0]);
const RUNS = Number(opt.runs), SETTLE = Number(opt.settle);
const PREFIX = "/custom_components/nle_schedule/frontend/";
const ENTRY = "nle-schedule-card.js";
if (!existsSync(join(builtDir, ENTRY))) throw new Error(`${ENTRY} not found in ${builtDir}`);

function staticGraph() {
  const seen = new Set();
  const walk = (rel) => {
    if (seen.has(rel)) return;
    seen.add(rel);
    // Minified ESM: `import ... from"./x.js"` or bare `import"./x.js"`; `import(` is not matched.
    for (const m of readFileSync(join(builtDir, rel), "utf8").matchAll(/(?:\bfrom|\bimport)\s*["']([^"']+\.js)["']/g))
      walk(posix.normalize(posix.join(posix.dirname(rel), m[1])));
  };
  walk(ENTRY);
  return seen;
}
const upFront = staticGraph();

// Harness: the real bundle with a fake hass, as in e2e/harness.ts minus the preview service
// (nothing calls it while loading). Built into a temp dir so the repo stays untouched.
const work = await mkdtemp(join(tmpdir(), "card-perf-"));
await writeFile(join(work, "harness.ts"), `
import { fixture } from ${JSON.stringify(resolve(import.meta.dirname, "../test/fixture.ts"))};
const hass: any = {
  user: { is_admin: true },
  config: { time_zone: "Europe/London" },
  states: {
    "sensor.living_room_schedule": { entity_id: "sensor.living_room_schedule", state: "aaaaaaaaaaaa",
      attributes: { ...fixture(), week_start: "monday", config_entry_id: "entry1", sha256: "a".repeat(64) } },
    "climate.living_room": { entity_id: "climate.living_room", state: "heat", attributes: { current_temperature: 20.4 } },
  },
  callWS: () => new Promise(() => {}),
};
await import(${JSON.stringify(PREFIX + ENTRY)} as any);
const card: any = document.createElement("nle-schedule-card");
Object.assign(card, { layout: "grid", preview: false, editMode: false, isPanel: false });
card.setConfig({ type: "custom:nle-schedule-card", entity: "sensor.living_room_schedule", climate_entity: "climate.living_room" });
card.hass = hass;
document.querySelector("#host")!.appendChild(card);
`);
await build({ entryPoints: [join(work, "harness.ts")], bundle: true, format: "esm", outfile: join(work, "harness.js"),
  external: ["/custom_components/*"], logLevel: "warning", target: "es2022" });
await writeFile(join(work, "index.html"), readFileSync(resolve(import.meta.dirname, "../e2e/index.html")));

const types = { ".js": "text/javascript", ".html": "text/html" };
const server = createServer(async (req, res) => {
  const path = new URL(req.url, "http://x").pathname;
  const file = path.startsWith(PREFIX) ? join(builtDir, path.slice(PREFIX.length)) : join(work, path === "/" ? "index.html" : path);
  let body;
  try { body = await readFile(file); } catch { res.writeHead(404); return res.end(); }
  // Plain bodies (gzip is computed separately) and no caching, so every run loads cold.
  res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream", "cache-control": "no-store" });
  res.end(body);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = `http://127.0.0.1:${server.address().port}`;

const cache = join(homedir(), "Library/Caches/ms-playwright");
const dir = existsSync(cache) ? readdirSync(cache).filter((d) => /^chromium-\d+$/.test(d)).sort().at(-1) : undefined;
const exe = dir ? join(cache, dir, "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing") : "/opt/pw-browsers/chromium";
const browser = await chromium.launch({ executablePath: existsSync(exe) ? exe : undefined });

// Registered before page.clock.install so it keeps the real rAF and performance.now, which the
// fake clock replaces. The glance counts as rendered at the first frame where the predicate holds;
// the message posted from that rAF runs after the frame is produced, which marks the paint.
const probe = `(() => {
  const perf = performance, now = perf.now.bind(perf), raf = requestAnimationFrame.bind(window);
  const p = (window.__probe = { fcp: null, lcp: null, detected: null, painted: null,
    resources: () => perf.getEntriesByType("resource").map((e) => ({ name: e.name, start: e.startTime })) });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === "first-contentful-paint") p.fcp = e.startTime; }).observe({ type: "paint", buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) p.lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
  const ch = new MessageChannel();
  ch.port1.onmessage = () => { p.painted = now(); };
  const tick = () => {
    if (${opt.glance}) { p.detected = now(); ch.port2.postMessage(0); return; }
    raf(tick);
  };
  raf(tick);
})()`;

const CATEGORIES = ["devtools.timeline", "disabled-by-default-devtools.timeline", "v8", "v8.execute",
  "disabled-by-default-v8.compile", "disabled-by-default-v8.cpu_profiler"];
// Main-thread compile work of lazily compiled functions; only outermost events count, as these nest.
const LAZY_COMPILE = /^V8\.(CompileCode|ParseFunction|CompileIgnition|CompileIgnitionFinalization|CompileLazy)$/;

const fileOf = (url) => {
  const path = URL.canParse(url) ? new URL(url).pathname : "";
  return path.startsWith(PREFIX) ? path.slice(PREFIX.length) : null;
};

function scriptCost(events) {
  const cost = {}; // file -> { background, module, lazyCompile, evaluate } in ms
  const add = (file, key, us) => { const c = (cost[file] ??= { background: 0, module: 0, lazyCompile: 0, evaluate: 0 }); c[key] += us / 1000; };
  const entryEval = events.find((e) => e.name === "v8.evaluateModule" && fileOf(e.args?.data?.url) === ENTRY);
  if (!entryEval) throw new Error("entry module evaluation not in trace");
  const { pid, tid } = entryEval;
  const main = (e) => e.pid === pid && e.tid === tid;

  for (const e of events) {
    if (e.ph !== "X") continue;
    if (e.name === "v8.parseOnBackground" && e.pid === pid && fileOf(e.args?.data?.url)) add(fileOf(e.args.data.url), "background", e.dur);
    if (e.name === "v8.compileModule" && main(e) && fileOf(e.args?.data?.url)) add(fileOf(e.args.data.url), "module", e.dur);
  }

  // Sampled stacks of the main thread: [start, end, innermost card file or null].
  const profile = events.find((e) => e.name === "Profile" && main(e));
  const nodes = new Map(), samples = [];
  let t = profile.args.data.startTime;
  for (const e of events) {
    if (e.name !== "ProfileChunk" || e.pid !== pid || e.id !== profile.id) continue;
    const d = e.args.data;
    for (const n of d.cpuProfile?.nodes ?? []) nodes.set(n.id, fileOf(n.callFrame.url) ?? (n.parent ? nodes.get(n.parent) : null) ?? null);
    (d.cpuProfile?.samples ?? []).forEach((id, i) => { t += d.timeDeltas[i]; samples.push([t, nodes.get(id) ?? null]); });
  }
  const spans = samples.slice(0, -1).map(([s, f], i) => [s, samples[i + 1][0], f]);
  const fileAt = (ts) => { // innermost card file on the stack at ts, binary search over spans
    let lo = 0, hi = spans.length - 1;
    while (lo <= hi) { const mid = (lo + hi) >> 1; if (spans[mid][1] <= ts) lo = mid + 1; else if (spans[mid][0] > ts) hi = mid - 1; else return [spans[mid][2], mid]; }
    return [null, lo];
  };

  const compiles = [];
  let end = -Infinity;
  for (const e of events.filter((e) => e.ph === "X" && main(e) && LAZY_COMPILE.test(e.name)).sort((a, b) => a.ts - b.ts)) {
    if (e.ts < end) continue;
    end = e.ts + e.dur;
    compiles.push([e.ts, end]);
    const [file, i] = fileAt(e.ts + e.dur / 2);
    const owner = file ?? spans.slice(i).find((s) => s[0] >= end)?.[2];
    if (owner) add(owner, "lazyCompile", e.dur);
  }

  // Card-labelled sample time not covered by a compile (both lists are sorted by start).
  let c = 0;
  for (const [s, e, file] of spans) {
    if (!file) continue;
    let covered = 0;
    while (c < compiles.length && compiles[c][1] <= s) c++;
    for (let k = c; k < compiles.length && compiles[k][0] < e; k++) covered += Math.min(e, compiles[k][1]) - Math.max(s, compiles[k][0]);
    add(file, "evaluate", e - s - covered);
  }
  return cost;
}

async function run(i) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, timezoneId: "Europe/London" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => r.status() >= 400 && !r.url().endsWith("favicon.ico") && errors.push(`${r.status()} ${r.url()}`));
  await page.addInitScript(probe);
  await page.clock.install({ time: new Date("2026-12-08T10:40:00Z") });
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const events = [];
  cdp.on("Tracing.dataCollected", (e) => events.push(...e.value));
  const complete = new Promise((r) => cdp.once("Tracing.tracingComplete", r));
  await cdp.send("Tracing.start", { traceConfig: { includedCategories: CATEGORIES }, transferMode: "ReportEvents" });
  await page.goto(`${origin}/index.html`);
  await page.waitForFunction(() => window.__probe.painted !== null, null, { timeout: 60000 });
  await page.waitForTimeout(SETTLE);
  const m = await page.evaluate(() => ({ ...window.__probe, resources: window.__probe.resources() }));
  await cdp.send("Tracing.end");
  await complete;
  await ctx.close();
  if (errors.length) throw new Error(`run ${i + 1}: ${errors.join("; ")}`);
  if (opt["trace-dir"]) {
    await mkdir(opt["trace-dir"], { recursive: true });
    await writeFile(join(opt["trace-dir"], `trace-${i + 1}.json`), JSON.stringify({ traceEvents: events }));
  }

  const loaded = m.resources.filter((r) => fileOf(r.name)).map((r) => ({ file: fileOf(r.name), start: r.start }));
  const entryStart = loaded.find((r) => r.file === ENTRY).start;
  const cost = scriptCost(events);
  const sum = (pred, keys) => Object.entries(cost).filter(([f]) => pred(f)).reduce((a, [, c]) => a + keys.reduce((b, k) => b + c[k], 0), 0);
  const isUp = (f) => upFront.has(f), isLazy = (f) => !upFront.has(f);
  return {
    firstRenderMs: m.painted, firstRenderFromEntryMs: m.painted - entryStart, glanceDetectedMs: m.detected, fcpMs: m.fcp, lcpMs: m.lcp,
    upFrontParseCompileMs: sum(isUp, ["background", "module", "lazyCompile"]), upFrontEvalMs: sum(isUp, ["evaluate"]),
    lazyParseCompileMs: sum(isLazy, ["background", "module", "lazyCompile"]), lazyEvalMs: sum(isLazy, ["evaluate"]),
    loaded: loaded.map((r) => ({ ...r, beforeFirstRender: r.start < m.painted })), cost,
  };
}

const runs = [];
for (let i = 0; i < RUNS; i++) {
  runs.push(await run(i));
  process.stderr.write(`run ${i + 1}/${RUNS}: first render ${runs.at(-1).firstRenderMs.toFixed(0)} ms\n`);
}
await browser.close();
server.close();
await rm(work, { recursive: true, force: true });

// Sizes are fixed per build; the set of files loaded is taken from all runs together.
const loadedFiles = [...new Set(runs.flatMap((r) => r.loaded.map((l) => l.file)))];
const files = loadedFiles.map((f) => {
  const body = readFileSync(join(builtDir, f));
  return { file: f, phase: upFront.has(f) ? "upFront" : "lazy", raw: body.length, gzip: gzipSync(body, { level: 9 }).length,
    beforeFirstRenderRuns: runs.filter((r) => r.loaded.some((l) => l.file === f && l.beforeFirstRender)).length };
});
const bytes = (phase, k) => files.filter((f) => f.phase === phase).reduce((a, f) => a + f[k], 0);
const stat = (xs) => {
  const v = xs.filter((x) => x != null).sort((a, b) => a - b);
  const r = (x) => Math.round(x * 10) / 10;
  return v.length ? { median: r(v.length % 2 ? v[v.length >> 1] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2), min: r(v[0]), max: r(v.at(-1)) } : null;
};
const METRICS = ["upFrontParseCompileMs", "upFrontEvalMs", "lazyParseCompileMs", "lazyEvalMs", "firstRenderMs", "firstRenderFromEntryMs", "glanceDetectedMs", "fcpMs", "lcpMs"];
const report = {
  builtDir, runs: RUNS, settleMs: SETTLE, glance: opt.glance,
  profile: { cpuThrottling: 4, viewport: "360x800", deviceScaleFactor: 2, mobile: true, timezone: "Europe/London", clock: "2026-12-08T10:40:00Z", browser: browser.version() },
  bytes: { upFrontRaw: bytes("upFront", "raw"), upFrontGzip: bytes("upFront", "gzip"), lazyRaw: bytes("lazy", "raw"), lazyGzip: bytes("lazy", "gzip") },
  files,
  summary: Object.fromEntries(METRICS.map((k) => [k, stat(runs.map((r) => r[k]))])),
  perRun: runs.map(({ loaded, ...r }) => r),
};
if (opt.json) await writeFile(opt.json, JSON.stringify(report, null, 2) + "\n");

const kb = (n) => (n / 1024).toFixed(1);
console.log(`${builtDir}  (${RUNS} runs, CPU x4, 360x800@2x)`);
console.log(`bytes   up front ${kb(report.bytes.upFrontRaw)} KB raw / ${kb(report.bytes.upFrontGzip)} KB gzip   lazy ${kb(report.bytes.lazyRaw)} KB raw / ${kb(report.bytes.lazyGzip)} KB gzip`);
for (const f of files) console.log(`  ${f.phase.padEnd(7)} ${f.file.padEnd(28)} ${kb(f.raw).padStart(6)} KB ${kb(f.gzip).padStart(6)} KB gz  before first render in ${f.beforeFirstRenderRuns}/${RUNS} runs`);
for (const k of METRICS) {
  const s = report.summary[k];
  console.log(`${k.padEnd(24)} ${s ? `${s.median} [${s.min}-${s.max}]` : "n/a"}`);
}
