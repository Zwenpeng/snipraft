import { build } from "esbuild";
import { readFile, mkdir, writeFile } from "node:fs/promises";
const read = (p) => readFile(p, "utf8");
const { outputFiles } = await build({
  entryPoints: ["src/app.js"],
  bundle: true,
  write: false,
  minify: true,
  target: ["chrome110", "firefox115", "safari16.4"],
  format: "iife",
  legalComments: "none",
});
const css = await read("src/style.css");
const html = (await read("src/index.html"))
  .replace("</head>", () => "<style>" + css + "</style></head>")
  .replace(
    "<!-- app -->",
    () => "<script>" + outputFiles[0].text + "</script>",
  );
await mkdir("dist", { recursive: true });
await writeFile(
  "dist/index.html",
  html + "\n<!--\n" + (await read("THIRD_PARTY.md")) + "\n-->\n",
);
