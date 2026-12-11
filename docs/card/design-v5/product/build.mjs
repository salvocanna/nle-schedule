// Builds the prototype page: `cd frontend && node ../docs/card/design-v5/product/build.mjs`
// (run `node build.mjs` in frontend first so the card bundle is current).
import { cpSync, rmSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";

const here = import.meta.dirname, dist = join(here, "dist");
const { build } = createRequire(join(here, "../../../../frontend/package.json"))("esbuild");
rmSync(dist, { recursive: true, force: true });
cpSync(join(here, "../../../../custom_components/nle_schedule/frontend"), dist, { recursive: true });
await build({ entryPoints: [join(here, "src/demo.ts")], bundle: true, format: "esm", minify: true, target: "es2022",
  outfile: join(dist, "demo.js"), external: ["./nle-schedule-card.js"], logLevel: "warning" });
