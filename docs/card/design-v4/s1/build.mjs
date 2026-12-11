// Builds a single self-contained index.html (inline JS, no network requests).
// Uses the esbuild already installed in frontend/node_modules.
import { build } from "../../../../frontend/node_modules/esbuild/lib/main.js";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
const here = new URL(".", import.meta.url).pathname;
mkdirSync(here + "dist", { recursive: true });
const common = { bundle: true, minify: true, format: "esm", target: ["es2020", "safari15"], write: false, legalComments: "none" };
const demo = await build({ ...common, entryPoints: [here + "src/main.ts"] });
const js = demo.outputFiles[0].text;
writeFileSync(here + "dist/demo.js", js);
// The card alone (what would ship in HA), to report its size honestly.
const card = await build({ ...common, entryPoints: [here + "src/card.ts"] });
writeFileSync(here + "dist/card.js", card.outputFiles[0].text);
const html = readFileSync(here + "src/index.html", "utf8").replace("/*__BUNDLE__*/", () => js.replace(/<\/script/g, "<\\/script"));
writeFileSync(here + "index.html", html);
const gz = (s) => (gzipSync(Buffer.from(s), { level: 9 }).length / 1024).toFixed(1);
console.log(`card.js ${(card.outputFiles[0].text.length / 1024).toFixed(1)} KB, ${gz(card.outputFiles[0].text)} KB gzip`);
console.log(`index.html ${(html.length / 1024).toFixed(1)} KB, ${gz(html)} KB gzip`);
