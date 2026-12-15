#!/usr/bin/env node
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
const page = await readFile(
  new URL("../dist/index.html", import.meta.url),
).catch(() => {
  console.error(
    "Missing dist/index.html. Run npm run build in the source checkout.",
  );
  process.exit(1);
});
const port = Number(process.env.PORT || 0);
if (!Number.isInteger(port) || port < 0 || port > 65535) {
  console.error("PORT must be a number from 0 to 65535.");
  process.exit(1);
}
const server = createServer((req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (!["GET", "HEAD"].includes(req.method)) return res.writeHead(405).end();
  if (!["/", "/index.html"].includes(req.url.split("?")[0]))
    return res.writeHead(404).end();
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(page);
});
server.on("error", (e) => {
  console.error(e.message);
  process.exitCode = 1;
});
server.listen(port, "127.0.0.1", () =>
  console.log(
    "Snipraft  →  http://127.0.0.1:" +
      server.address().port +
      "/\nPress Ctrl+C to stop.",
  ),
);
