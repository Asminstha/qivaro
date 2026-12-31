// Local preview of dist/, applying the same security headers as the host config.
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";

const root = resolve("dist");
const base = (process.env.BASE_PATH ?? "").replace(/\/+$/, "");
const port = Number(process.env.PORT ?? 4173);
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff": "font/woff", ".png": "image/png", ".xml": "application/xml", ".txt": "text/plain", ".webmanifest": "application/manifest+json" };
const headers = Object.fromEntries(readFileSync(join(root, "_headers"), "utf8").split("\n\n")[0].split("\n").slice(1).map((l) => { const i = l.indexOf(":"); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));

createServer((req, res) => {
  try {
  let path = decodeURIComponent(new URL(req.url, "http://x").pathname.replace(/%(?![0-9a-f]{2})/gi, "%25"));
  if (base && path.startsWith(base)) path = path.slice(base.length) || "/";
  let file = join(root, normalize(path));
  if (file.startsWith(root) && existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
  const found = file.startsWith(root) && existsSync(file);
  if (!found) file = join(root, "404.html");
  const body = readFileSync(file);
  res.writeHead(found ? 200 : 404, { ...headers, "Content-Type": types[extname(file)] ?? "application/octet-stream" });
  res.end(body);
  } catch {
    if (!res.headersSent) res.writeHead(503, { "Content-Type": "text/plain" });
    res.end("Rebuilding. Refresh in a moment.");
  }
}).listen(port, () => console.log(`http://localhost:${port}${base}/`));
