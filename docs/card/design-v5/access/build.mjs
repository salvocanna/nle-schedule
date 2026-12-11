// Builds index.html: the real card + demo, bundled into one inline module (no network requests).
// Usage (from frontend/, which has esbuild): node ../docs/card/design-v5/access/build.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
const here = import.meta.dirname;
const { build } = createRequire(join(here, "../../../../frontend/package.json"))("esbuild");
const r = await build({ entryPoints: [join(here, "src/demo.ts")], bundle: true, format: "esm", minify: true, target: "es2022",
  write: false, legalComments: "none", logLevel: "warning", nodePaths: [join(here, "../../../../frontend/node_modules")] });
const js = r.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
mkdirSync(join(here, "dist"), { recursive: true });
writeFileSync(join(here, "dist/demo.js"), r.outputFiles[0].text);
const html = readFileSync(join(here, "src/page.html"), "utf8").replace("/*JS*/", () => js);
writeFileSync(join(here, "index.html"), html);
console.log(`index.html ${(html.length / 1024).toFixed(1)} KB`);
