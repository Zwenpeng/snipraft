import { zipSync, strToU8 } from "fflate";
import { brief, manifest, intents, num, validate } from "./model.js";

const canvas = (w, h) => {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  return el.getContext("2d");
};
export async function decode(src) {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}
export async function readProject(file) {
  if (file.size > 180_000_000) throw Error("Project exceeds 180 MB");
  const p = validate(JSON.parse(await file.text()));
  for (const r of p.refs) {
    const img = await decode(r.src);
    if (img.naturalWidth !== r.w || img.naturalHeight !== r.h)
      throw Error("Image size mismatch");
  }
  return p;
}
export async function importImage(file) {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 24_000_000
  )
    throw Error("Choose a PNG, JPEG or WebP up to 24 MB");
  const url = URL.createObjectURL(file);
  try {
    const img = await decode(url);
    const w = img.naturalWidth,
      h = img.naturalHeight;
    if (w * h > 24000000 || w > 16384 || h > 16384)
      throw Error("Image exceeds 24 MP or 16,384 px per side");
    // Flatten animation and discard metadata before saving the reference.
    const ctx = canvas(w, h);
    ctx.drawImage(img, 0, 0);
    const src = ctx.canvas.toDataURL();
    if (src.length > 40000000)
      throw Error("Decoded image exceeds 30 MB. Resize the image first.");
    return {
      id: crypto.randomUUID(),
      name: file.name.slice(0, 120),
      src,
      w,
      h,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}
export function download(data, name, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
async function png(c) {
  const blob = await new Promise((resolve) => c.canvas.toBlob(resolve));
  if (!blob) throw Error("Unable to encode image. Try a smaller board.");
  return new Uint8Array(await blob.arrayBuffer());
}
export async function handoff(p) {
  const layout = canvas(p.w, p.h),
    files = Object.create(null),
    m = manifest(p);
  layout.fillStyle = "white";
  layout.fillRect(0, 0, p.w, p.h);
  for (const [i, b] of p.blocks.entries()) {
    const { x, y, w, h } = b.crop;
    const part = canvas(w, h);
    // Isolate the exact source rectangle BEFORE resampling the layout.
    part.drawImage(
      await decode(p.refs.find((r) => r.id === b.ref).src),
      -x,
      -y,
    );
    files[m.regions[i].asset] = await png(part);
    layout.drawImage(part.canvas, b.x, b.y, b.w, b.h);
    part.canvas.width = 0;
  }
  files["layout.png"] = await png(layout);
  const size = Math.max(10, Math.min(30, Math.round(p.w / 78)));
  layout.font = "bold " + size + "px monospace";
  layout.lineWidth = Math.max(size / 7, 1);
  p.blocks.forEach((b, i) => {
    layout.fillStyle = layout.strokeStyle = intents[b.intent][2];
    layout.strokeRect(b.x, b.y, b.w, b.h);
    const tag = num(i) + " " + b.intent.toUpperCase() + (b.locked ? " *" : "");
    const w = layout.measureText(tag).width + size;
    const x = Math.max(0, Math.min(p.w - w, b.x)),
      y = Math.min(p.h - 1.7 * size, b.y);
    layout.fillRect(x, y, w, 1.7 * size);
    layout.fillStyle = "white";
    layout.fillText(tag, x + size * 0.5, y + size * 1.19);
  });
  files["map.png"] = await png(layout);
  files["layout.json"] = strToU8(JSON.stringify(m, null, 2));
  files["BRIEF.md"] = strToU8(brief(p));
  return zipSync(files, { level: 0 });
}
