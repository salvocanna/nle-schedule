// Bundles the card into the integration so one install serves it. Entry stays a fixed name
// (the integration auto-loads it with ?v=<version>); everything else is a chunk it imports.
import { build } from "esbuild";
import { gzipSync } from "node:zlib";
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const out = "../custom_components/nle_schedule/frontend";

// The card's CSS lives in a template string (styles.ts); drop its comments and spare whitespace.
const squeezeCss = {
  name: "squeeze-css",
  setup(b) {
    b.onLoad({ filter: /src\/styles\.ts$/ }, ({ path }) => ({
      loader: "ts",
      contents: readFileSync(path, "utf8").replace(/`([^`]*)`/, (_, c) => "`" + c
        .replace(/\/\*[^]*?\*\//g, "").replace(/\s+/g, " ").replace(/\s*([{};,>])\s*/g, "$1").replace(/;}/g, "}").trim() + "`"),
    }));
  },
};
rmSync(out, { recursive: true, force: true });
const res = await build({
  metafile: true,
  entryPoints: { "nle-schedule-card": "src/card.ts" },
  bundle: true, splitting: true, format: "esm", minify: true, target: "es2022",
  outdir: out, chunkNames: "chunks/[name]-[hash]", legalComments: "eof", // keep the @license banners React ships in each chunk
  banner: { js: "/*! Third-party licences: THIRD_PARTY_LICENSES.txt next to this file */" }, logLevel: "warning",
  plugins: [squeezeCss],
  define: { "process.env.NODE_ENV": '"production"' }, // React's production build
});

// The full licence text of every npm package in the bundle (motion's packages ship no banner),
// in one file next to the entry, so it travels with every install.
const pkgRoots = new Map();
for (const input of Object.keys(res.metafile.inputs)) {
  if (!input.includes("node_modules/")) continue;
  let d = dirname(input);
  while (d.includes("node_modules/") && !existsSync(join(d, "package.json"))) d = dirname(d);
  const pkg = JSON.parse(readFileSync(join(d, "package.json"), "utf8"));
  if (!pkg.name || pkgRoots.has(pkg.name)) continue;
  const lic = readdirSync(d).find((f) => /^licen[cs]e/i.test(f));
  if (!lic) throw new Error(`no licence file in ${pkg.name}`);
  pkgRoots.set(pkg.name, `${pkg.name} ${pkg.version} (${pkg.license})\n\n${readFileSync(join(d, lic), "utf8").trim()}\n`);
}
writeFileSync(`${out}/THIRD_PARTY_LICENSES.txt`,
  "The NLE Schedule card bundles the following packages.\n\n" +
  [...pkgRoots.keys()].sort().map((k) => pkgRoots.get(k)).join("\n" + "-".repeat(72) + "\n\n"));

// Size report (gzip). No pass/fail budget: the card is React + motion now, a deliberate choice;
// the numbers are here so a change in size is seen.
//   entry      the file HA loads, plus what it imports statically
//   view       the chunk the entry imports at once to draw the card (React, motion, the view)
//   on use     loaded when idle or on first use: the ring's and the chart's gestures, the list editor
const outs = res.metafile.outputs;
const key = (f) => Object.keys(outs).find((k) => k.endsWith("/" + f));
const closure = (k, seen = new Set()) => { if (seen.has(k)) return seen; seen.add(k); for (const i of outs[k].imports) if (i.kind === "import-statement") closure(i.path, seen); return seen; };
const entryK = key("nle-schedule-card.js");
const entry = closure(entryK);
const appK = Object.keys(outs).find((k) => outs[k].entryPoint === "src/app.tsx");
const view = appK ? closure(appK) : new Set();
const files = readdirSync(out, { recursive: true }).filter((f) => f.endsWith(".js"));
const sum = { entry: [0, 0], view: [0, 0], "on use": [0, 0] };
for (const f of files.sort()) {
  const raw = readFileSync(`${out}/${f}`);
  const gz = gzipSync(raw, { level: 9 }).length;
  const k = key(f);
  const phase = entry.has(k) ? "entry" : view.has(k) ? "view" : "on use";
  sum[phase][0] += raw.length; sum[phase][1] += gz;
  console.log(`${f.padEnd(40)} ${(gz / 1024).toFixed(1).padStart(6)} KB gzip  ${phase}`);
}
for (const [p, [raw, gz]] of Object.entries(sum)) console.log(`${p.padEnd(8)} ${(gz / 1024).toFixed(1).padStart(6)} KB gzip (${(raw / 1024).toFixed(1)} KB)`);
