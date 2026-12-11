import { build } from "../../../../../frontend/node_modules/esbuild/lib/main.js";
const here = new URL(".", import.meta.url).pathname;
const r = await build({ entryPoints: [here + "ops-fuzz.ts"], bundle: true, format: "esm", platform: "node", write: false });
await import("data:text/javascript;base64," + Buffer.from(r.outputFiles[0].text).toString("base64"));
