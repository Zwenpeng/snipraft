import test from "node:test";
import assert from "node:assert/strict";
import {
  blank,
  rect,
  region,
  bounded,
  resize,
  snap,
  placement,
  history,
  validate,
  manifest,
  brief,
  palette,
} from "../src/model.js";
function sample() {
  const p = blank();
  p.refs.push({
    id: "a",
    name: "private.png",
    src: "data:image/png;base64,AAAA",
    w: 300,
    h: 200,
  });
  p.blocks.push({
    id: "b",
    ref: "a",
    name: "Header",
    intent: "keep",
    locked: true,
    note: "标题",
    crop: rect(10, 10, 80, 90),
    ...rect(50, 50, 100, 200),
  });
  return p;
}
test("backward drag and bounded crops", () => {
  assert.deepEqual(
    region({ x: 33, y: 49 }, { x: 3, y: 2 }, blank()),
    rect(3, 2, 30, 47),
  );
  assert.deepEqual(
    bounded(rect(-10, 999, 4444, -2), blank()),
    rect(0, 999, 1200, 1),
  );
});
test("corner drags preserve the opposite corner", () => {
  const r = rect(20, 40, 100, 80);
  assert.deepEqual(resize(r, "nw", -30, -50, blank()), rect(0, 0, 120, 120));
  assert.deepEqual(resize(r, "se", -200, -200, blank()), rect(20, 40, 8, 8));
  assert.deepEqual(resize(r, "ne", 30, 10, blank()), rect(20, 50, 130, 70));
  assert.deepEqual(resize(r, "sw", 10, 10, blank()), rect(30, 40, 90, 90));
});
test("geometry stays inside the artboard across dimensions", () => {
  for (let i = 1; i < 400; i++) {
    const area = { w: 101 + i, h: 500 - i },
      r = bounded(rect(i / 4, i / 2, i, 401 - i), area);
    for (const c of ["ne", "nw", "se", "sw"]) {
      const n = resize(r, c, i - 200, 210 - i, area);
      assert.deepEqual(bounded(n, area), n);
    }
  }
});
test("snap to sibling edges, center and bypass", () => {
  const p = sample(),
    r = rect(152, 253, 100, 100);
  assert.deepEqual(snap(r, p, "other", 5).result, rect(150, 250, 100, 100));
  assert.deepEqual(snap(r, p, "other", -1).result, r);
  assert.equal(snap({ ...r, x: 547 }, p, "b", 4).result.x, 550);
});
test("placement stacks below existing layers and scales down", () => {
  assert.deepEqual(
    placement(sample(), { w: 2400, h: 800 }),
    rect(0, 250, 1200, 400),
  );
  assert.deepEqual(
    placement(sample(), { w: 200, h: 900 }),
    rect(500, 50, 200, 900),
  );
});
test("history coalesces typing and clears future after edits", () => {
  const s = history(0);
  s.push(1);
  s.replace(2);
  s.undo();
  assert.equal(s.value, 0);
  s.redo();
  assert.equal(s.value, 2);
  s.undo();
  s.push(4);
  assert.equal(s.canRedo, false);
  for (let i = 1; i <= 60; i++) s.push(i);
  for (let i = 1; i <= 60; i++) s.undo();
  assert.equal(s.value, 10);
});
test("project round trip removes unrecognized properties", () => {
  const p = sample();
  assert.deepEqual(validate({ ...p, debug: "discard" }), p);
});
const mutations = {
  "unknown version": (p) => (p.version = 2),
  "non-image URL": (p) => (p.refs[0].src = "https://example.invalid/a.png"),
  "SVG data": (p) => (p.refs[0].src = "data:image/svg+xml;base64,AAAA"),
  "unbound layer": (p) => (p.blocks[0].ref = "wrong"),
  "reused IDs": (p) => (p.blocks[0].id = "a"),
  "oversized image": (p) => (p.refs[0].h = 20000),
  "out of bounds crop": (p) => (p.blocks[0].crop.x = 290),
  "invalid position": (p) => (p.blocks[0].x = NaN),
  "invalid intent": (p) => (p.blocks[0].intent = "toString"),
  "zero width": (p) => (p.w = 0),
  "negative width": (p) => (p.blocks[0].w = -1),
  "unexpected lock type": (p) => (p.blocks[0].locked = "false"),
  "oversized note": (p) => (p.blocks[0].note = "x".repeat(2001)),
};
for (const [name, mutate] of Object.entries(mutations))
  test("reject " + name, () => {
    const p = sample();
    mutate(p);
    assert.throws(() => validate(p));
  });
test("agent manifest excludes original filenames, coordinates and source data", () => {
  const p = sample(),
    m = manifest(p),
    json = JSON.stringify(m);
  assert.doesNotMatch(json, /private|AAAA|"crop"|data:image/);
  assert.equal(m.regions[0].asset, "crops/01.png");
  assert.equal(m.regions[0].x, 50);
});
test("brief includes locks and differences between removal and deletion", () => {
  const p = sample();
  p.blocks.push({ ...p.blocks[0], intent: "remove", locked: false });
  assert.match(brief(p), /KEEP, LOCKED/);
  assert.match(brief(p), /标题/);
  assert.match(brief(p), /Omit the indicated element/);
});
test("palette ignores transparent pixels and groups similar colors", () => {
  assert.deepEqual(
    palette([255, 0, 0, 255, 252, 0, 0, 255, 0, 0, 0, 0, 0, 0, 255, 255]),
    ["#FE0000", "#0000FF"],
  );
});
