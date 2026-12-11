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
await build({
  entryPoints: { "nle-schedule-card": "src/card.ts" },
  bundle: true, splitting: true, format: "esm", minify: true, target: "es2022",
  outdir: out, chunkNames: "chunks/[name]-[hash]", legalComments: "none", logLevel: "warning",
  plugins: [squeezeCss],
});

// Size budgets from docs/card/DECISION.md (gzip).
const files = readdirSync(out, { recursive: true }).filter((f) => f.endsWith(".js"));
let entry = 0, lazy = 0;
for (const f of files) {
  const gz = gzipSync(readFileSync(`${out}/${f}`)).length;
  console.log(`${f.padEnd(40)} ${(gz / 1024).toFixed(1)} KB gzip`);
  // The list editor and the card's own editing code load on demand; every other chunk loads with the card.
  if (f.startsWith("chunks/editor-") || f.startsWith("chunks/edit-")) lazy += gz; else entry += gz;
}
const fail = [];
if (entry > 20 * 1024) fail.push(`card ${entry} > 20 KB`);
if (lazy > 35 * 1024) fail.push(`editor ${lazy} > 35 KB`);
if (fail.length) { console.error("Budget exceeded:", fail.join("; ")); process.exit(1); }
