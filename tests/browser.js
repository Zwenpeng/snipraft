import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { once } from "node:events";
import { chromium } from "playwright";
import { unzipSync, strFromU8 } from "fflate";
const out = "output/playwright/";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.CI ? "chromium" : "chrome",
});
const server = spawn(process.execPath, ["bin/serve.js"], {
  env: { ...process.env, PORT: "0" },
  windowsHide: true,
});
try {
  const [info] = await once(server.stdout, "data");
  const url = info.toString().match(/http:\S+/)[0];
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    acceptDownloads: true,
  });
  const problems = [];
  page.on("pageerror", (e) => {
    problems.push(e.message);
    console.log(e.message);
  });
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text());
  });
  page.setDefaultTimeout(5000);
  await page.goto(url);
  const snap = (name) => page.screenshot({ path: out + name + ".png" });
  await snap("start");
  await page.locator(".piece").first().waitFor();
  assert.equal(await page.locator(".piece").count(), 3);
  assert.equal((await fetch(url + "package.json")).status, 404);
  assert.equal((await fetch(url, { method: "POST" })).status, 405);
  console.log("Local app and HTTP routes OK");

  async function download(selector) {
    const got = page.waitForEvent("download");
    await page.click(selector);
    return readFile(await (await got).path());
  }
  const getZip = async () => {
    await page.click("#export");
    return download("#body .primary");
  };
  const demoZip = await getZip();
  await writeFile(out + "example.zip", demoZip);
  const files = unzipSync(demoZip);
  await writeFile(out + "map.png", files["map.png"]);
  await writeFile(out + "BRIEF.md", files["BRIEF.md"]);
  assert.deepEqual(Object.keys(files).sort(), [
    "BRIEF.md",
    "crops/01.png",
    "crops/02.png",
    "crops/03.png",
    "layout.json",
    "layout.png",
    "map.png",
  ]);
  assert.match(strFromU8(files["BRIEF.md"]), /Try the synth/);
  assert.equal(
    JSON.parse(strFromU8(files["layout.json"])).regions[0].locked,
    true,
  );
  console.log("Demo ZIP and manifest OK");
  await page.click("#recrop");
  await snap("crop");
  await page.click("#close");
  await page.click("#colors button:first-of-type");
  assert.match(await page.inputValue("#note"), /#[A-F0-9]{6}$/);
  await page.click("#undo");
  await page.click("#duplicate");
  await page.click("#lower");
  await page.click("#raise");
  await page.click("#delete");
  await page.click("#undo");
  assert.equal(await page.locator(".piece").count(), 4);
  await page.click("#redo");
  assert.equal(await page.locator(".piece").count(), 3);
  await download("#save");
  await page.click("#project");
  await page.click("#body button:first-child");
  const png = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 400;
    c.height = 240;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "red";
    ctx.fillRect(0, 0, 400, 240);
    ctx.fillStyle = "#00ff00";
    ctx.fillRect(100, 60, 200, 120);
    return c.toDataURL().split(",")[1];
  });
  await page.setInputFiles("#images", {
    name: "private-name.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  });
  async function drag(x, y, x2, y2) {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x2, y2, { steps: 8 });
    await page.mouse.up();
  }
  const source = await page.locator("#source").boundingBox();
  await drag(source.x + 100, source.y + 60, source.x + 300, source.y + 180);
  assert.deepEqual(
    await page
      .locator("#body input")
      .evaluateAll((els) => els.map((e) => e.valueAsNumber)),
    [100, 60, 200, 120],
  );
  await page.click("#body .primary");
  const piece = page.locator(".piece").first(),
    initial = await piece.boundingBox();
  await drag(initial.x + 22, initial.y + 20, initial.x + 72, initial.y + 80);
  const moved = await piece.boundingBox();
  assert.ok(moved.y > initial.y + 50);
  await drag(
    moved.x + moved.width - 1,
    moved.y + moved.height - 1,
    moved.x + moved.width + 33,
    moved.y + moved.height + 28,
  );
  assert.ok((await piece.boundingBox()).width > moved.width + 15);
  await page.fill("#note", "更改文字 <img src=x>");
  await page.click("#intents button:last-child");
  await page.click("#lock");
  assert.equal(await page.isDisabled("#delete"), true);
  const saved = await download("#save");
  const project = JSON.parse(saved);
  assert.deepEqual(project.blocks[0].crop, { x: 100, y: 60, w: 200, h: 120 });
  const bundle = unzipSync(await getZip());
  const record = JSON.parse(strFromU8(bundle["layout.json"]));
  assert.equal(record.regions[0].intent, "remove");
  assert.doesNotMatch(
    strFromU8(bundle["layout.json"]),
    /private-name|data:image/,
  );
  assert.match(strFromU8(bundle["BRIEF.md"]), /更改文字/);
  for (const name of ["crops/01.png", "layout.png"]) {
    const clean = await page.evaluate(
      async (src) => {
        const img = new Image();
        img.src = src;
        await img.decode();
        const c = document.createElement("canvas");
        c.width = img.width;
        c.height = img.height;
        const ctx = c.getContext("2d");
        ctx.drawImage(img, 0, 0);
        const data = ctx.getImageData(0, 0, img.width, img.height).data;
        for (let i = 0; i < data.length; i += 4)
          if (data[i + 1] !== 255) return false;
        return true;
      },
      "data:image/png;base64," + Buffer.from(bundle[name]).toString("base64"),
    );
    assert.ok(clean, "Only green and white pixels expected in " + name);
  }
  console.log(
    "Image import, drag crop, move, resize, lock, ZIP pixel isolation OK",
  );
  await page.goto(new URL("../dist/index.html", import.meta.url).href);
  await page.locator(".piece").first().waitFor();
  await page.click("#project");
  await page.setInputFiles("#load", {
    name: "board.snipraft.json",
    mimeType: "application/json",
    buffer: saved,
  });
  await page.locator("#modal").waitFor({ state: "hidden" });
  assert.equal(await page.inputValue("#note"), project.blocks[0].note);
  assert.equal(await page.isDisabled("#delete"), true);
  await page.click("#project");
  await page.click("#body button:nth-child(3)");
  await page.click("#lang");
  await snap("zh");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(100);
  await snap("mobile");
  await page.click('[data-tab="right"]');
  await page.click("#lock");
  assert.equal(await page.isDisabled("#note"), true);
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  console.log("Offline HTML, project round trip, Chinese and mobile tabs OK");
  assert.deepEqual(problems, []);
} finally {
  server.kill();
  await browser.close();
}
