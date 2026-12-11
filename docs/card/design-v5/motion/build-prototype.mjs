// Builds index.html: one self-contained page (the real card source + a fake hass), no network.
// Usage: node docs/card/design-v5/motion/build-prototype.mjs   (esbuild from frontend/node_modules)
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
const here = import.meta.dirname, repo = resolve(here, "../../../..");
const { build } = createRequire(join(repo, "frontend/package.json"))("esbuild");
const r = await build({ entryPoints: [join(here, "src/demo.ts")], bundle: true, format: "esm", minify: true, target: "es2022", write: false, legalComments: "none",
  // the card's CSS template: same comment/whitespace squeeze as frontend/build.mjs
  plugins: [{ name: "squeeze-css", setup(b) { b.onLoad({ filter: /src\/styles\.ts$/ }, ({ path }) => ({ loader: "ts", contents: readFileSync(path, "utf8").replace(/`([^`]*)`/, (_, c) => "`" + c.replace(/\/\*[^]*?\*\//g, "").replace(/\s+/g, " ").trim() + "`") })); } }] });
const js = r.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const page = readFileSync(join(here, "src/page.html"), "utf8").replace("/*JS*/", () => js);
writeFileSync(join(here, "index.html"), page);
console.log(`index.html ${(page.length / 1024).toFixed(1)} KB`);
