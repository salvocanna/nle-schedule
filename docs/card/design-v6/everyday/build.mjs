// Builds the phone prototype into one self-contained index.html (no network requests).
// Run from the repo's frontend folder (for esbuild): node ../docs/card/design-v6/everyday/build.mjs
import { createRequire } from "node:module";
const { build } = createRequire(process.cwd() + "/package.json")("esbuild"); // the frontend's esbuild
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
const here = import.meta.dirname;
const r = await build({ entryPoints: [`${here}/src/proto.ts`], bundle: true, format: "esm", minify: true, target: "es2022", write: false, legalComments: "none", logLevel: "warning" });
const js = r.outputFiles[0].text.replace(/<\/(script)/gi, "<\\/$1");
const html = readFileSync(`${here}/src/page.html`, "utf8").replace("/*JS*/", () => js);
writeFileSync(`${here}/index.html`, html);
console.log(`index.html ${(html.length / 1024).toFixed(1)} KB, ${(gzipSync(html).length / 1024).toFixed(1)} KB gzip`);
