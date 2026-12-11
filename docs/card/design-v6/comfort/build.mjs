// Builds the prototype page: node build.mjs (run from this folder; uses frontend's node_modules).
import { createRequire } from "node:module";
import { rmSync } from "node:fs";
const req = createRequire(new URL("../../../../frontend/package.json", import.meta.url));
const { build } = req("esbuild");
rmSync(new URL("./app", import.meta.url), { recursive: true, force: true });
await build({ entryPoints: { proto: "src/proto.ts" }, bundle: true, splitting: true, format: "esm", minify: true, target: "es2022",
  outdir: "app", chunkNames: "c-[hash]", legalComments: "none", logLevel: "warning",
  nodePaths: [new URL("../../../../frontend/node_modules", import.meta.url).pathname] });
