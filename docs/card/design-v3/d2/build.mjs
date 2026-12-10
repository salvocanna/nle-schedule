// node build.mjs  -> dist/demo.js (demo page) and dist/card.js (card alone, for the size budget)
import { createRequire } from "node:module";
import { gzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const here = fileURLToPath(new URL(".", import.meta.url));
const nodePaths = [here + "../../../../frontend/node_modules"];
const { build } = createRequire(here + "../../../../frontend/package.json")("esbuild");
const common = { bundle: true, minify: true, format: "esm", target: "es2021", nodePaths, logLevel: "warning" };
await build({ ...common, entryPoints: [here + "src/demo.ts"], outfile: here + "dist/demo.js" });
await build({ ...common, entryPoints: [here + "src/card.ts"], outfile: here + "dist/card.js", metafile: true });
await build({ ...common, entryPoints: [here + "src/springs.ts"], outfile: here + "dist/springs.js" });
// lit alone, to separate framework cost from card cost
await build({ ...common, stdin: { contents: 'export * from "lit"; export * from "lit/directives/repeat.js";', resolveDir: here }, outfile: here + "dist/lit-only.js" });
for (const f of ["card.js", "lit-only.js", "springs.js"]) {
  const b = readFileSync(here + "dist/" + f);
  console.log(f.padEnd(12), (b.length / 1024).toFixed(1), "KB min,", (gzipSync(b, { level: 9 }).length / 1024).toFixed(1), "KB gzip");
}
