// Bundles the card into the integration so one install serves it. Entry stays a fixed name
// (the integration auto-loads it with ?v=<version>); the editor is a lazily loaded chunk.
import { build } from "esbuild";
import { gzipSync } from "node:zlib";
import { readFileSync, readdirSync, rmSync } from "node:fs";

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
  outdir: out, chunkNames: "chunks/[name]-[hash]", legalComments: "none", logLevel: "warning",
  plugins: [squeezeCss],
});

// Size budgets from docs/card/DECISION.md (gzip).
// Eager = the entry file plus everything it statically imports (transitively); the rest loads on
// demand (the list editor, the card's editing code, the ring's gestures).
const outs = res.metafile.outputs;
const key = (f) => Object.keys(outs).find((k) => k.endsWith("/" + f));
const eager = new Set();
const walk = (k) => { if (eager.has(k)) return; eager.add(k); for (const i of outs[k].imports) if (i.kind === "import-statement") walk(i.path); };
walk(key("nle-schedule-card.js"));
const files = readdirSync(out, { recursive: true }).filter((f) => f.endsWith(".js"));
let entry = 0, lazy = 0;
for (const f of files) {
  const gz = gzipSync(readFileSync(`${out}/${f}`)).length;
  const isEager = eager.has(key(f));
  console.log(`${f.padEnd(40)} ${(gz / 1024).toFixed(1)} KB gzip${isEager ? "" : "  (lazy)"}`);
  if (isEager) entry += gz; else lazy += gz;
}
const fail = [];
if (entry > 20 * 1024) fail.push(`card ${entry} > 20 KB`);
if (lazy > 35 * 1024) fail.push(`editor ${lazy} > 35 KB`);
if (fail.length) { console.error("Budget exceeded:", fail.join("; ")); process.exit(1); }
