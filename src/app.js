import {
  blank,
  palette,
  fields,
  history,
  snap,
  placement,
  resize,
  clamp,
  bounded,
  intents,
  num,
  brief,
  validate,
} from "./model.js";
import { demo } from "./demo.js";
import { download, handoff, importImage, readProject } from "./media.js";
import {
  $,
  node,
  icon,
  button,
  handles,
  position,
  pointer,
  numbers,
  cropper,
} from "./ui.js";

let zh = false;
const t = (en, cn) => (zh ? cn : en);
let stack = history(demo()),
  selected = stack.value.blocks[1].id;
const project = () => stack.value,
  active = () => project().blocks.find((b) => b.id === selected);
let zoom = 1,
  offset = { x: 0, y: 0 },
  dirty = false,
  timer,
  dragging = false;
const desk = $("desk"),
  board = $("board"),
  modal = $("modal"),
  body = $("body");
const uid = () => crypto.randomUUID();
document
  .querySelectorAll("[data-icon]")
  .forEach((el) => el.prepend(icon(el.dataset.icon)));
const translations = [...document.querySelectorAll("[data-zh]")].map((el) => [
  el,
  el.textContent,
]);
function toast(text) {
  const el = $("toast");
  el.textContent = text;
  el.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => (el.hidden = true), 4000);
}
function error(e) {
  const message = t("Could not complete action. ", "操作未完成。") + e.message;
  if (modal.open) {
    if (!$("error")) {
      const p = node("p");
      p.id = "error";
      body.append(p);
    }
    $("error").textContent = message;
  } else toast(message);
}
function dialog(title, cls = "") {
  modal.className = cls;
  $("heading").textContent = title;
  body.replaceChildren();
  if (!modal.open) modal.showModal();
}
$("close").onclick = () => modal.close();
function showTab(id) {
  for (const el of document.querySelectorAll("main>*"))
    el.classList.toggle("visible", el.id === id);
  for (const el of document.querySelectorAll("[data-tab]"))
    el.classList.toggle("active", el.dataset.tab === id);
}
document
  .querySelectorAll("[data-tab]")
  .forEach((el) => (el.onclick = () => showTab(el.dataset.tab)));
showTab("workspace");
function commit(p, id = selected) {
  stack.push(p);
  selected = id;
  dirty = true;
  render();
}
function replace(block) {
  commit(
    {
      ...project(),
      blocks: project().blocks.map((b) => (b.id === block.id ? block : b)),
    },
    block.id,
  );
}
function patch(changes) {
  const b = active();
  if (!b || b.locked) return;
  replace({ ...b, ...changes });
}
function insert(block) {
  const p = { ...project(), blocks: [...project().blocks, block] };
  validate(p);
  commit(p, block.id);
}
function reset(p, example = false) {
  stack = history(p);
  selected = p.blocks[example ? 1 : 0]?.id;
  dirty = false;
  showTab("workspace");
  render();
  fit();
}
function step(undo) {
  if (dragging) return;
  if (undo ? !stack.canUndo : !stack.canRedo) return;
  if (undo) stack.undo();
  else stack.redo();
  if (!active()) selected = project().blocks.at(-1)?.id;
  dirty = true;
  render();
}
function crop(ref, b) {
  dialog(t("Crop reference", "裁剪参考图") + " · " + ref.name, "crop");
  cropper(body, ref, b, t, (c) => {
    try {
      if (b) {
        const next = { ...b, crop: c };
        validate({
          ...project(),
          blocks: project().blocks.map((o) => (o.id === b.id ? next : o)),
        });
        replace(next);
      } else
        insert({
          id: uid(),
          ref: ref.id,
          name: t("Region ", "区域 ") + num(project().blocks.length),
          note: "",
          locked: false,
          intent: "use",
          crop: c,
          ...placement(project(), c),
        });
      modal.close();
      showTab("workspace");
    } catch (e) {
      error(e);
    }
  });
}
function references() {
  const p = project();
  $("count").textContent = p.refs.length;
  $("refs").replaceChildren();
  for (const ref of p.refs) {
    const card = node("div"),
      btn = button("", () => crop(ref), "ref"),
      img = node("img");
    btn.setAttribute("aria-label", t("Crop", "裁剪") + " · " + ref.name);
    img.src = ref.src;
    img.alt = ref.name;
    btn.append(img);
    const row = node("div", "refrow row"),
      remove = button("", () => {
        if (project().blocks.some((b) => b.ref === ref.id))
          return toast(
            t(
              "Delete the layers using this image first.",
              "请先删除引用此图的图层。",
            ),
          );
        commit({
          ...project(),
          refs: project().refs.filter((r) => r.id !== ref.id),
        });
      });
    remove.append(icon("close"));
    remove.title = t("Remove reference", "删除参考图");
    row.append(node("span", "", ref.name), remove);
    card.append(btn, row);
    $("refs").append(card);
  }
}
function swatches() {
  const b = active(),
    el = $("colors"),
    item = drawn.get(b?.id);
  el.replaceChildren();
  if (!item || b.locked) return;
  const canvas = node("canvas");
  canvas.width = canvas.height = 72;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(item.el.querySelector("canvas"), 0, 0, 72, 72);
  const colors = palette(ctx.getImageData(0, 0, 72, 72).data);
  if (colors.length) el.append(node("span", "", t("Add color", "取色")));
  for (const color of colors) {
    const btn = button("", () => {
      const next = (active().note + " " + color).trim();
      if (next.length > 2000)
        return toast(t("Note is full", "说明字数已达上限"));
      patch({ note: next });
    });
    btn.title = t("Add to note ", "加入说明 ") + color;
    btn.style.setProperty("--swatch", color);
    el.append(btn);
  }
}
function inspector() {
  const p = project(),
    b = active(),
    i = p.blocks.indexOf(b);
  $("layers").replaceChildren();
  $("nLayers").textContent = p.blocks.length;
  p.blocks.forEach((o, index) => {
    const el = button(
      "",
      () => {
        selected = o.id;
        render();
      },
      "layer" + (b === o ? " active" : ""),
    );
    el.style.setProperty("--tag", intents[o.intent][2]);
    el.append(node("b", "", num(index)), node("span", "", o.name));
    if (o.locked) el.append(icon("lock"));
    $("layers").prepend(el);
  });
  $("raise").disabled = !b || b.locked || i === p.blocks.length - 1;
  $("lower").disabled = !b || b.locked || i === 0;
  $("goal").value = p.goal;
  $("goal").placeholder = t(
    "What should the agent build?",
    "描述这次要实现的页面",
  );
  $("props").hidden = !b;
  if (!b) return;
  $("lock").classList.toggle("active", b.locked);
  $("lock").replaceChildren(icon(b.locked ? "lock" : "unlock"));
  $("name").value = b.name;
  $("note").value = b.note;
  $("note").placeholder = t("Describe what should change…", "描述具体要求…");
  for (const id of ["recrop", "stretch", "name", "delete", "note"])
    $(id).disabled = b.locked;
  $("intents").replaceChildren();
  for (const [key, v] of Object.entries(intents)) {
    const btn = button(
      v[zh ? 1 : 0],
      () => patch({ intent: key }),
      b.intent === key ? "active" : "",
    );
    btn.style.setProperty("--tag", v[2]);
    btn.disabled = b.locked;
    btn.title = v[3];
    $("intents").append(btn);
  }
  swatches();
  numbers(
    $("geometry"),
    b,
    fields,
    (key, v) => patch(bounded({ ...b, [key]: v }, p)),
    b.locked,
  );
}
const drawn = new Map();
function draw() {
  const p = project();
  position(board, { ...offset, w: p.w * zoom, h: p.h * zoom }, 1);
  $("empty").hidden = !!p.blocks.length;
  $("fit").textContent = Math.round(zoom * 100) + "%";
  for (const [id, item] of drawn)
    if (!p.blocks.some((b) => b.id === id)) {
      item.el.remove();
      drawn.delete(id);
    }
  p.blocks.forEach((b, i) => {
    const ref = p.refs.find((r) => r.id === b.ref);
    let item = drawn.get(b.id);
    if (!item || item.src !== ref.src || item.crop !== b.crop) {
      item?.el.remove();
      const el = node("div"),
        surface = node("canvas"),
        pin = node("span", "pin"),
        img = new Image();
      const { x, y, w, h } = b.crop;
      surface.width = w;
      surface.height = h;
      img.onload = () => {
        surface.getContext("2d").drawImage(img, -x, -y);
        if (selected === b.id) swatches();
      };
      img.src = ref.src;
      el.dataset.id = b.id;
      el.append(surface, pin);
      board.append(el);
      item = { el, pin, src: ref.src, crop: b.crop };
      drawn.set(b.id, item);
    }
    const { el, pin } = item;
    el.style.zIndex = String(i + 1);
    position(el, b, zoom);
    el.className =
      "piece" +
      (selected === b.id ? " selected" : "") +
      (b.locked ? " fixed" : "");
    el.style.setProperty("--tag", intents[b.intent][2]);
    pin.textContent = num(i);
    el.querySelectorAll(".grip").forEach((h) => h.remove());
    if (selected === b.id && !b.locked) handles(el);
  });
}
function fit() {
  if (!desk.clientWidth) return;
  const p = project();
  zoom = Math.min(
    (desk.clientWidth - 88) / p.w,
    (desk.clientHeight - 54) / p.h,
    2,
  );
  zoom = Math.max(zoom, 0.005);
  offset = {
    x: (desk.clientWidth - p.w * zoom) / 2,
    y: (desk.clientHeight - p.h * zoom) / 2,
  };
  draw();
}
function magnify(amount, x = desk.clientWidth / 2, y = desk.clientHeight / 2) {
  const n = clamp(zoom * amount, 0.005, 8);
  offset = {
    x: x + ((offset.x - x) * n) / zoom,
    y: y + ((offset.y - y) * n) / zoom,
  };
  zoom = n;
  draw();
}
function render() {
  $("undo").disabled = !stack.canUndo;
  $("redo").disabled = !stack.canRedo;
  const p = project();
  $("title").value = p.title;
  $("export").disabled = !p.blocks.length;
  $("boardSize").replaceChildren(icon("frame"), p.w + " × " + p.h);
  references();
  draw();
  inspector();
}
desk.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    if (!dragging)
      magnify(
        e.deltaY > 0 ? 0.88 : 1 / 0.88,
        e.clientX - desk.getBoundingClientRect().left,
        e.clientY - desk.getBoundingClientRect().top,
      );
  },
  { passive: false },
);
desk.onpointerdown = (e) => {
  if (dragging || e.button > 1 || e.target.closest("#empty")) return;
  const el = e.target.closest(".piece"),
    corner = e.target.dataset.corner;
  if (!el || e.button === 1) {
    const start = offset;
    dragging = true;
    pointer(
      e,
      (_, x, y) => {
        offset = { x: start.x + x, y: start.y + y };
        draw();
      },
      () => (dragging = false),
    );
    return;
  }
  selected = el.dataset.id;
  draw();
  inspector();
  const b = active(),
    p = project();
  if (!b || b.locked) return;
  let next;
  dragging = true;
  pointer(
    e,
    (event, dx, dy) => {
      const x = Math.round(dx / zoom),
        y = Math.round(dy / zoom);
      board.querySelectorAll(".guide").forEach((g) => g.remove());
      if (corner) next = resize(b, corner, x, y, p);
      else {
        const { result, guides } = snap(
          { ...b, x: b.x + x, y: b.y + y },
          p,
          b.id,
          event.altKey ? -1 : Math.min(30, 6 / zoom),
        );
        next = result;
        for (const [axis, value] of Object.entries(guides)) {
          const line = node("div", "guide");
          position(
            line,
            axis === "x"
              ? { x: value, y: 0, w: 1 / zoom, h: p.h }
              : { x: 0, y: value, w: p.w, h: 1 / zoom },
            zoom,
          );
          board.append(line);
        }
      }
      position(el, next, zoom);
    },
    () => {
      dragging = false;
      board.querySelectorAll(".guide").forEach((g) => g.remove());
      if (next && project() === p) replace({ ...b, ...next });
    },
  );
};
$("plus").onclick = () => magnify(1.25);
$("minus").onclick = () => magnify(0.8);
$("center").onclick = $("fit").onclick = fit;
new ResizeObserver(fit).observe(desk);
$("undo").onclick = () => step(true);
$("redo").onclick = () => step(false);
$("lock").onclick = () => replace({ ...active(), locked: !active().locked });
$("stretch").onclick = () => {
  const b = active(),
    p = project(),
    h = Math.max(1, Math.round((b.crop.h * p.w) / b.crop.w));
  if (h > p.h)
    return toast(t("Increase artboard height first.", "请先增加画布高度。"));
  patch(bounded({ ...b, w: p.w, h, x: 0 }, p));
};
$("recrop").onclick = () =>
  crop(
    project().refs.find((r) => r.id === active().ref),
    active(),
  );
$("delete").onclick = () => {
  if (!active() || active().locked) return;
  const blocks = project().blocks.filter((b) => b.id !== selected);
  commit({ ...project(), blocks }, blocks.at(-1)?.id ?? null);
};
$("duplicate").onclick = () => {
  const b = active();
  if (!b) return;
  try {
    insert({
      ...b,
      id: uid(),
      locked: false,
      name: (b.name + " copy").slice(0, 120),
      ...bounded({ ...b, x: b.x + 24, y: b.y + 24 }, project()),
    });
  } catch (e) {
    error(e);
  }
};
function reorder(d) {
  const blocks = [...project().blocks],
    i = blocks.indexOf(active());
  if (i < 0 || !blocks[i + d] || blocks[i].locked) return;
  [blocks[i], blocks[i + d]] = [blocks[i + d], blocks[i]];
  commit({ ...project(), blocks });
}
$("raise").onclick = () => reorder(1);
$("lower").onclick = () => reorder(-1);

for (const key of ["title", "goal", "name", "note"]) {
  const input = $(key);
  let editing = false;
  input.onblur = () => (editing = false);
  input.oninput = () => {
    const record = (next) => {
      if (editing) stack.replace(next);
      else stack.push(next);
      editing = true;
    };
    const p = project(),
      b = active(),
      value = input.value;
    if (["title", "goal"].includes(key)) record({ ...p, [key]: value });
    else if (b && !b.locked) {
      record({
        ...p,
        blocks: p.blocks.map((o) => (o === b ? { ...o, [key]: value } : o)),
      });
      if (key === "name")
        $("layers").querySelector(".active span").textContent = value;
    }
    dirty = true;
    $("undo").disabled = false;
    $("redo").disabled = true;
  };
}
$("boardSize").onclick = () => {
  const p = project();
  dialog(t("Artboard", "画板设置"));
  const name = node("input");
  name.value = p.title;
  name.maxLength = 120;
  name.setAttribute("aria-label", "Title");
  const grid = node("div", "grid"),
    size = { w: p.w, h: p.h };
  numbers(grid, size, ["w", "h"], (k, v) => (size[k] = v));
  const save = button(
    t("Apply", "应用"),
    () => {
      const next = { ...p, ...size, title: name.value };
      try {
        validate(next);
      } catch {
        return error(
          Error(
            t(
              "Use 100–4096 × 100–8192. All layers must fit.",
              "尺寸范围 100–4096 × 100–8192，不能超出图层边界。",
            ),
          ),
        );
      }
      commit(next);
      modal.close();
      fit();
    },
    "primary",
  );
  body.append(
    name,
    node(
      "p",
      "",
      t("Size in pixels · Layers stay in place", "单位为像素 · 保持原图层位置"),
    ),
    grid,
    node("p"),
    save,
  );
};
$("upload").onclick =
  $("add").onclick =
  $("choose").onclick =
    () => $("images").click();
let busy = false;
async function addImages(files) {
  if (!files.length || busy) return;
  busy = true;
  try {
    const refs = [];
    for (const file of files) {
      refs.push(await importImage(file));
      validate({ ...project(), refs: [...project().refs, ...refs] });
    }
    commit({ ...project(), refs: [...project().refs, ...refs] });
    if (refs.length === 1) crop(refs[0]);
    else {
      showTab("left");
      toast(t("Click a reference to crop.", "点击参考图开始裁剪。"));
    }
  } catch (e) {
    error(e);
  } finally {
    busy = false;
  }
}
$("images").onchange = (e) => {
  addImages([...e.target.files]);
  e.target.value = "";
};
window.addEventListener("dragover", (e) => e.preventDefault());
window.addEventListener("drop", (e) => {
  e.preventDefault();
  if (!modal.open) addImages([...e.dataTransfer.files]);
});
window.addEventListener("paste", (e) => {
  if (!modal.open && e.clipboardData.files.length) {
    e.preventDefault();
    addImages([...e.clipboardData.files]);
  }
});
function ask() {
  return (
    !dirty ||
    confirm(
      t(
        "Discard unsaved edits? Save a project first to keep them.",
        "放弃未保存的内容？如需保留请先保存工程。",
      ),
    )
  );
}
$("project").onclick = () => {
  dialog(t("Project", "工程"));
  body.append(
    button(t("New blank board", "新建空白画布"), () => {
      if (ask()) {
        reset(blank());
        modal.close();
      }
    }),
    button(t("Open project…", "打开工程…"), () => $("load").click()),
    button(t("Load synth example", "载入合成器示例"), () => {
      if (ask()) {
        reset(demo(), true);
        modal.close();
      }
    }),
    node(
      "p",
      "",
      t(
        "Save a project to keep your work. It contains full original images. No autosave.",
        "请保存工程以保留工作。工程包含完整原图，不会自动保存。",
      ),
    ),
  );
};
$("load").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file || !ask()) return;
  try {
    const p = await readProject(file);
    reset(p);
    modal.close();
  } catch (e) {
    error(e);
  }
};
function saveProject() {
  const p = project();
  const data = JSON.stringify(p);
  if (new Blob([data]).size > 180000000)
    return toast(
      t(
        "Project exceeds 180 MB. Remove unused references.",
        "工程超过 180 MB，请移除未使用图片。",
      ),
    );
  download(data, "board.snipraft.json", "application/json");
  dirty = false;
  toast(
    t(
      "Project download requested · Includes full images",
      "已请求下载工程，包含完整原图",
    ),
  );
}
$("save").onclick = saveProject;
$("export").onclick = () => {
  const p = project();
  dialog(t("Export brief", "交付给 AI"));
  const row = node("div", "row"),
    pre = node("pre", "", brief(p));
  const zip = button(
    t("Download ZIP", "下载 ZIP"),
    async () => {
      zip.disabled = true;
      zip.textContent = t("Packing…", "打包中…");
      try {
        download(await handoff(p), "snipraft.zip", "application/zip");
        modal.close();
      } catch (e) {
        error(e);
      } finally {
        zip.disabled = false;
        zip.textContent = t("Download ZIP", "下载 ZIP");
      }
    },
    "primary",
  );
  const copy = button(
    t("Copy brief", "复制说明"),
    async () => {
      try {
        await navigator.clipboard.writeText(pre.textContent);
        copy.textContent = t("Copied", "已复制");
      } catch {
        const r = document.createRange();
        r.selectNodeContents(pre);
        getSelection().removeAllRanges();
        getSelection().addRange(r);
        copy.textContent = t("Press Ctrl/Cmd+C", "按 Ctrl/Cmd+C 复制");
      }
    },
    "border",
  );
  row.append(copy, zip);
  body.append(
    node(
      "p",
      "",
      t(
        "Includes BRIEF.md, layout.json, layout.png, map.png and all crops, even covered or Remove layers. Review them before sharing.",
        "包含 BRIEF.md、layout.json、布局图、编号图和所有裁图（含被遮挡和标记移除的图层）。分享前请检查。",
      ),
    ),
    pre,
    row,
  );
};
$("lang").onclick = () => {
  zh = !zh;
  document.documentElement.lang = zh ? "zh-CN" : "en";
  $("lang").textContent = zh ? "EN" : "中文";
  for (const [key, cn] of Object.entries({
    upload: "导入图片",
    save: "保存工程",
    export: "交付给 AI",
    undo: "撤销",
    redo: "重做",
    minus: "缩小",
    fit: "适配画布",
    plus: "放大",
    center: "适配画布",
    raise: "上移一层",
    lower: "下移一层",
    lock: "锁定或解锁",
    duplicate: "复制图层",
    delete: "删除图层",
    stretch: "按原始比例铺满宽度",
    help: "帮助",
    close: "关闭",
  })) {
    const el = $(key);
    el.dataset.en ??= el.title;
    el.title = t(el.dataset.en, cn);
  }
  for (const [el, text] of translations)
    el.textContent = t(text, el.dataset.zh);
  render();
};
$("help").onclick = () => {
  dialog(t("Quick guide", "使用说明"));
  for (const [en, cn] of [
    [
      "File → New blank board to start fresh. Add PNG, JPEG or WebP. Drag a corner of the crop or draw from the shaded area.",
      "从工程菜单新建画布。导入 PNG、JPEG 或 WebP，拖动裁剪框四角，或在阴影区重新框选。",
    ],
    [
      "Drag to snap edges. Alt disables snapping. Resize with corner handles. Change layer order with arrows. Lock freezes edits until unlocked.",
      "拖动吸附边缘，Alt 关闭吸附，拖四角缩放。箭头调整层级。锁定后需解锁才可修改。",
    ],
    [
      "Remove is an instruction for the agent. The trash button deletes a layer. Recrop keeps its canvas dimensions.",
      "移除是给 AI 的指令，删除图层请用垃圾桶按钮。重裁保持画布上的尺寸。",
    ],
    [
      "Save project keeps the original images. Export brief shares only the crops and directions. No autosave.",
      "工程包含原始图片，交付包只含裁图与说明。不会自动保存。",
    ],
    [
      "F fit · Ctrl/Cmd Z undo · Shift Z with Ctrl/Cmd redo · Ctrl/Cmd D duplicate · Ctrl/Cmd S save · Shift + arrows move 10 px",
      "F 适配 · Ctrl/Cmd Z 撤销 · 加 Shift 重做 · Ctrl/Cmd D 复制 · Ctrl/Cmd S 保存 · Shift + 方向键移动 10 像素",
    ],
  ])
    body.append(node("p", "", t(en, cn)));
};
window.addEventListener("keydown", (e) => {
  if (modal.open || dragging) return;
  const key = e.key.toLowerCase(),
    cmd = e.ctrlKey || e.metaKey;
  if (cmd && key === "s") {
    e.preventDefault();
    saveProject();
    return;
  }
  if (e.target.matches("input,textarea")) return;
  if (cmd && ["z", "y", "d"].includes(key)) {
    e.preventDefault();
    if (key === "d") $("duplicate").click();
    else step(key === "z" && !e.shiftKey);
    return;
  }
  if (e.altKey || cmd) return;
  if (key === "f") fit();
  if (key === "delete" || key === "backspace") $("delete").click();
  const b = active(),
    dir = {
      arrowleft: [-1, 0],
      arrowright: [1, 0],
      arrowdown: [0, 1],
      arrowup: [0, -1],
    }[key];
  if (!b || !dir || b.locked) return;
  e.preventDefault();
  const stepSize = e.shiftKey ? 10 : 1;
  patch(
    bounded(
      { ...b, x: b.x + stepSize * dir[0], y: b.y + stepSize * dir[1] },
      project(),
    ),
  );
});
window.addEventListener("beforeunload", (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = true;
  }
});
render();
fit();
