// Builds the prototype into one self-contained index.html (no chunks, no network).
// Usage (from the repo root): node docs/card/design-v6/interaction/build.mjs
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const here = import.meta.dirname;
const require = createRequire(join(here, "../../../../frontend/package.json"));
const { build } = require("esbuild");
const res = await build({
  entryPoints: [join(here, "src/demo.ts")], bundle: true, format: "esm", minify: true, target: "es2022",
  write: false, legalComments: "none", logLevel: "warning",
});
const js = res.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const shell = readFileSync(join(here, "src/shell.html"), "utf8");
writeFileSync(join(here, "index.html"), shell.replace("<!--APP-->", () => `<script type="module">${js}</script>`));
writeFileSync(join(here, "demo.js"), js); // the same bundle, for reading
console.log(`index.html ${(readFileSync(join(here, "index.html")).length / 1024).toFixed(1)} KB`);
