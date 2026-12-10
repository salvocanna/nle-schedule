// Minimal static server for the prototype: node serve.mjs [port]  ->  http://localhost:8733/proto/
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL(".", import.meta.url));
const types = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".css": "text/css" };
export function serve(port = 8733) {
  const s = http.createServer(async (req, res) => {
    let p = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^\/+/, "");
    if (p.endsWith("/") || p === "") p += "index.html";
    try {
      const body = await readFile(join(root, p));
      res.writeHead(200, { "content-type": types[extname(p)] ?? "application/octet-stream" });
      res.end(body);
    } catch {
      res.writeHead(404).end("not found");
    }
  });
  return new Promise((r) => s.listen(port, "127.0.0.1", () => r(s)));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) serve(Number(process.argv[2]) || 8733).then(() => console.log("http://localhost:8733/proto/"));
