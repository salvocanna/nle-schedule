// Builds the single-file prototype: index.html with the card, sample schedule and mock inlined.
// Run from frontend/:  node ../docs/card/design-v6/dataviz/build.mjs
import { createRequire } from "node:module";
import { join } from "node:path";
import { writeFileSync } from "node:fs";
const here = import.meta.dirname;
const { build } = createRequire(join(here, "../../../../frontend/package.json"))("esbuild");
const r = await build({ entryPoints: [join(here, "src/proto.ts")], bundle: true, format: "esm", minify: true, target: "es2022", write: false, legalComments: "none", logLevel: "warning" });
const js = r.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
writeFileSync(join(here, "index.html"), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Heating · ring as a chart (prototype)</title>
<style>
  body { margin: 0; padding: 10px; background: #f2f3f5; font-family: system-ui, -apple-system, sans-serif; color: #1c1c1e;
    --primary-color: #03a9f4; --card-background-color: #fff; --primary-text-color: #1c1c1e; --secondary-text-color: #6b6b70; --divider-color: #e3e3e6; }
  html.dark body { background: #111214; color: #e9e9ec; color-scheme: dark;
    --primary-color: #3aa8f0; --card-background-color: #1c1d20; --primary-text-color: #e9e9ec; --secondary-text-color: #9a9ca3; --divider-color: rgba(255,255,255,.12); --ha-card-border-color: #2a2b2f; }
  #host { max-width: 520px; margin: 0 auto; }
  .note { max-width: 520px; margin: 0 auto 10px; font-size: 13px; line-height: 1.4; color: var(--secondary-text-color); }
  .note b { color: var(--primary-text-color); }
  #nav { max-width: 520px; margin: 12px auto; display: flex; flex-wrap: wrap; gap: 6px; font-size: 14px; }
  #nav a { padding: 10px 12px; min-height: 24px; border-radius: 10px; background: var(--card-background-color); color: var(--primary-color); text-decoration: none; }
  #nav span { flex-basis: 100%; height: 0; }
</style></head><body>
<p class="note"><b>Prototype: the ring as a chart.</b> Sample schedule; the room line is <b>simulated</b>, not measured. Hold the ring and slide round it to compare plan and room. Previews are mocked locally: nothing is sent anywhere.</p>
<div id="host"></div>
<nav id="nav" aria-label="Prototype options"></nav>
<script type="module">${js}</script></body></html>
`);
console.log(`index.html ${(Buffer.byteLength(js) / 1024).toFixed(1)} KB script`);
