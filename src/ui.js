import { bounded, fields, resize, region } from "./model.js";
export const $ = (id) => document.getElementById(id);
export function node(tag, cls = "", text = "") {
  const el = document.createElement(tag);
  el.className = cls;
  el.textContent = text;
  return el;
}
const paths = {
  plus: "M5 12h14M12 5v14",
  minus: "M5 12h14",
  close: "M6 6l12 12M6 18 18 6",
  lock: "M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3M12 14v3",
  unlock: "M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0M12 14v3",
  save: "M4 3h13l4 4v14H3V3z M8 3v6h8V3M7 21v-8h10v8",
  export: "M12 4v11m-5-5 5 5 5-5M4 15v5h16v-5",
  upload: "M12 16V4m-5 5 5-5 5 5M4 15v5h16v-5",
  folder: "M3 5h7l2 3h9v12H3z",
  undo: "M4 10h10a6 6 0 0 1 0 12M9 5l-5 5 5 5",
  redo: "M20 10H10a6 6 0 0 0 0 12M15 5l5 5-5 5",
  up: "M5 12l7-7 7 7M12 5v15",
  down: "M5 12l7 7 7-7M12 19V4",
  frame: "M7 3v18M17 3v18M3 7h18M3 17h18",
  fit: "M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5",
  copy: "M8 8h13v13H8zM4 16H3V3h13v1",
  crop: "M6 2v16h16M2 6h16v16",
  trash: "M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7",
};
export function icon(name) {
  const ns = "http://www.w3.org/2000/svg",
    svg = document.createElementNS(ns, "svg"),
    path = document.createElementNS(ns, "path");
  for (const [k, v] of Object.entries({
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "1.8",
    "stroke-linejoin": "round",
    "stroke-linecap": "round",
    "aria-hidden": "true",
  }))
    svg.setAttribute(k, v);
  path.setAttribute("d", paths[name]);
  svg.append(path);
  return svg;
}
export function button(text, click, cls = "") {
  const el = node("button", cls, text);
  el.onclick = click;
  return el;
}
export function handles(el) {
  for (const d of ["nw", "ne", "sw", "se"]) {
    const h = node("span", "grip " + d);
    h.dataset.corner = d;
    el.append(h);
  }
}
export function position(el, r, scale) {
  Object.assign(el.style, {
    left: r.x * scale + "px",
    top: r.y * scale + "px",
    width: r.w * scale + "px",
    height: r.h * scale + "px",
  });
}
export function pointer(e, onmove, done) {
  e.preventDefault();
  const id = e.pointerId,
    owner = e.currentTarget;
  owner.setPointerCapture(id);
  function move(m) {
    if (m.pointerId === id)
      onmove(m, m.clientX - e.clientX, m.clientY - e.clientY);
  }
  function finish(m) {
    if (m.pointerId !== id) return;
    owner.removeEventListener("pointermove", move);
    owner.removeEventListener("lostpointercapture", finish);
    done();
  }
  owner.addEventListener("pointermove", move);
  owner.addEventListener("lostpointercapture", finish);
}
export function numbers(target, values, keys, change, locked = false) {
  target.replaceChildren();
  for (const k of keys) {
    const label = node("label", "", k.toUpperCase()),
      input = node("input");
    input.type = "number";
    input.value = values[k];
    input.disabled = locked;
    input.onchange = () => {
      if (input.value) change(k, Math.round(input.valueAsNumber));
      else input.value = values[k];
    };
    label.append(input);
    target.append(label);
  }
}
export function cropper(body, ref, existing, t, save) {
  let current = existing
    ? { ...existing.crop }
    : { x: 0, y: 0, w: ref.w, h: ref.h };
  const view = node("div"),
    source = node("div"),
    image = node("img"),
    sel = node("div"),
    grid = node("div", "grid"),
    row = node("div", "row");
  view.id = "view";
  source.id = "source";
  sel.id = "selection";
  image.src = ref.src;
  handles(sel);
  source.append(image, sel);
  view.append(source);
  const info = node(
    "p",
    "",
    t(
      "Draw a rectangle or drag the handles. Zoom in for long pages.",
      "拖出裁剪框，或拖动四角调整。长图可放大后滚动。",
    ),
  );
  let zoom = 1;
  function scale() {
    return source.getBoundingClientRect().width / ref.w;
  }
  function render() {
    const base = Math.min(
      view.clientWidth,
      ref.w,
      (innerHeight * 0.5 * ref.w) / ref.h,
    );
    source.style.width = Math.max(1, base * zoom) + "px";
    source.style.height = (Math.max(1, base * zoom) * ref.h) / ref.w + "px";
    sel.classList.toggle("full", current.w === ref.w && current.h === ref.h);
    position(sel, current, scale());
    numbers(grid, current, fields, (k, v) => {
      current = bounded({ ...current, [k]: v }, ref);
      render();
    });
  }
  const confirm = button(
    existing ? t("Apply crop", "应用裁剪") : t("Add to board", "放入画布"),
    () => save(current),
    "primary",
  );
  row.append(
    button(
      "−",
      () => {
        zoom = Math.max(1, zoom / 1.5);
        render();
      },
      "border",
    ),
    button(
      "+",
      () => {
        zoom = Math.min(64, zoom * 1.5);
        render();
      },
      "border",
    ),
    button(t("Full image", "整张图"), () => {
      current = { x: 0, y: 0, w: ref.w, h: ref.h };
      render();
    }),
    node("div", "grow"),
    confirm,
  );
  body.append(info, view, grid, row);
  render();
  source.onpointerdown = (e) => {
    if (e.button !== 0) return;
    const s = scale(),
      box = source.getBoundingClientRect(),
      a = { x: (e.clientX - box.left) / s, y: (e.clientY - box.top) / s };
    const corner = e.target.dataset.corner,
      start = current;
    pointer(
      e,
      (_, dx, dy) => {
        const x = Math.round(dx / s),
          y = Math.round(dy / s);
        if (
          !corner &&
          sel.classList.contains("full") &&
          Math.abs(dx) + Math.abs(dy) < 4
        )
          return;
        current = corner
          ? resize(start, corner, x, y, ref, 1)
          : e.target === sel && !sel.classList.contains("full")
            ? bounded({ ...start, x: start.x + x, y: start.y + y }, ref)
            : region(a, { x: a.x + x, y: a.y + y }, ref);
        position(sel, current, s);
      },
      render,
    );
  };
}
