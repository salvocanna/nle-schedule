// node build.mjs  ->  proto/proto.js (harness) and dist/card.js (the card alone, for size)
import { build } from "../../../../frontend/node_modules/esbuild/lib/main.js";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
const here = fileURLToPath(new URL(".", import.meta.url));
const nodePaths = [here + "../../../../frontend/node_modules"];
const common = { bundle: true, format: "esm", target: "es2021", minify: true, nodePaths, logLevel: "warning" };
await build({ ...common, entryPoints: [here + "src/proto.ts"], outfile: here + "proto/proto.js" });
await build({ ...common, entryPoints: [here + "src/card.ts"], outfile: here + "dist/card.js", metafile: true }).then((r) => {
  const js = readFileSync(here + "dist/card.js");
  console.log("card bundle:", js.length, "B min,", gzipSync(js, { level: 9 }).length, "B gzip");
  for (const [f, o] of Object.entries(r.metafile.outputs["dist/card.js"]?.inputs ?? Object.values(r.metafile.outputs)[0].inputs)) console.log("  ", o.bytesInOutput, f.replace(/.*node_modules\//, ""));
});
