// Build: bundle + minify, then inline into a single self-contained index.html.
import { build } from "../../../../frontend/node_modules/esbuild/lib/main.js";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
const here = new URL(".", import.meta.url).pathname;
mkdirSync(here + "dist", { recursive: true });
const common = { bundle: true, minify: true, format: "esm", target: ["es2020", "safari15"], legalComments: "none", logLevel: "warning" };
await build({ ...common, entryPoints: [here + "src/card.ts"], outfile: here + "dist/card.js" });
await build({ ...common, entryPoints: [here + "src/demo.ts"], outfile: here + "dist/demo.js" });
const js = readFileSync(here + "dist/demo.js", "utf8").replace(/<\/script/gi, "<\\/script");
const page = readFileSync(here + "index.src.html", "utf8").replace("<!--SCRIPT-->", `<script type="module">${js}</script>`);
writeFileSync(here + "index.html", page);
const card = readFileSync(here + "dist/card.js");
console.log(`card.js ${card.length} B, gzip ${gzipSync(card, { level: 9 }).length} B; index.html ${page.length} B, gzip ${gzipSync(page, { level: 9 }).length} B`);
