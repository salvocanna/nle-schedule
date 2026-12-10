// node build.mjs  -> dist/card.js (+ gzip sizes)
import { build } from "../../../../../frontend/node_modules/esbuild/lib/main.js";
import { gzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const here = path.dirname(fileURLToPath(import.meta.url));
const nm = path.resolve(here, "../../../../../frontend/node_modules");
const common = { bundle: true, minify: true, format: "esm", target: "es2021", nodePaths: [nm], legalComments: "none", tsconfigRaw: { compilerOptions: { useDefineForClassFields: false } } };
await build({ ...common, entryPoints: [path.join(here, "src/card.ts")], outfile: path.join(here, "dist/card.js"), metafile: false });
// Size of our own code alone (lit marked external).
await build({ ...common, entryPoints: [path.join(here, "src/card.ts")], outfile: path.join(here, "dist/card.nolit.js"), external: ["lit"] });
await build({ ...common, entryPoints: [path.join(here, "src/motion.ts")], outfile: path.join(here, "dist/motion.js") });
for (const f of ["card.js", "card.nolit.js", "motion.js"]) {
  const b = readFileSync(path.join(here, "dist", f));
  console.log(f.padEnd(16), String(b.length).padStart(7), "B raw", String(gzipSync(b, { level: 9 }).length).padStart(6), "B gzip");
}
