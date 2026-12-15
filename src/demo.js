import { blank, rect } from "./model.js";

// The three fictional landing pages are drawn locally, including the instruments.
export function demo() {
  const ink = "#191a1d",
    paper = "#f9f8f3",
    orange = "#ff5424",
    lime = "#d9fb51",
    lilac = "#b3adff";
  const el = document.createElement("canvas");
  el.width = 1200;
  el.height = 810;
  const c = el.getContext("2d");
  function box(x, y, w, h, color, r = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }
  function label(text, x, y, size, color = ink, weight = 600, font = "Arial") {
    c.fillStyle = color;
    c.font = weight + " " + size + "px " + font;
    c.fillText(text, x, y);
  }
  function dot(x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function knob(x, y, r) {
    dot(x + 3, y + 7, r + 2, "#0003");
    dot(x, y + 4, r + 1, "#101014");
    const g = c.createLinearGradient(x - r, y - r, x + r, y + r);
    g.addColorStop(0, "#595a60");
    g.addColorStop(1, "#111216");
    dot(x, y, r, g);
    box(x - 2, y - r + 2, 4, r * 0.62, paper, 2);
  }
  function synth(x, y, s, angle) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(s, s);
    c.shadowColor = "#39210e66";
    c.shadowOffsetY = 24 * s;
    c.shadowOffsetX = 12 * s;
    c.shadowBlur = 30 * s;
    box(-258, -174, 516, 370, "#716e65", 25);
    c.shadowColor = "transparent";
    box(-258, -188, 516, 366, "#fffef8", 26);
    const g = c.createLinearGradient(0, -188, 60, 178);
    g.addColorStop(0, "#f5f4f0");
    g.addColorStop(1, "#c0c0b9");
    box(-258, -185, 516, 366, g, 25);
    box(-233, -158, 213, 116, ink, 10);
    label("SEQ 01", -218, -131, 13, lime, 700, "monospace");
    label("120 BPM", -96, -131, 13, lime, 700, "monospace");
    for (let i = 0; i < 59; i++) {
      const a = 3 + Math.abs(Math.sin(i * 0.38) * Math.cos(i * 0.11)) * 31;
      box(-218 + i * 3.1, -93 - a, 2, a * 2, lime);
    }
    label("POCKET  /  01", 7, -132, 17, ink, 800);
    for (let i = 0; i < 7; i++) box(155 + i * 11, -151, 5, 28, "#696868", 3);
    for (let i = 0; i < 4; i++) {
      knob(26 + i * 59, -76, 21);
      dot(26 + i * 59, -110, 3, orange);
    }
    for (let i = 0; i < 16; i++) {
      let x = -232 + (i % 8) * 59,
        y = -13 + Math.floor(i / 8) * 60;
      box(x + 1, y + 4, 51, 51, "#33343a", 8);
      box(x, y, 51, 50, [0, 3, 7, 9, 14].includes(i) ? orange : "#faf9f6", 8);
      label(String(i + 1).padStart(2, "0"), x + 7, y + 17, 12);
    }
    for (let i = 0; i < 8; i++)
      box(-232 + i * 59, 119, 51, 33, i === 6 ? orange : ink, 7);
    label("▶", 136, 141, 15, paper);
    dot(206, 135, 6, paper);
    c.restore();
  }
  function nav(name, bg, fg) {
    box(0, 0, 1200, 94, bg);
    for (let i = 0; i < 5; i++) {
      let h = [17, 34, 44, 27, 14][i];
      box(48 + i * 8, 47 - h / 2, 6, h, fg, 4);
    }
    label(name, 99, 59, 33, fg, 800);
    label("Instruments       Sounds       Journal", 425, 54, 20, fg);
    label("Bag (0)   ↗", 1055, 54, 20, fg);
    box(0, 93, 1200, 1, "#3332");
  }
  function tiles(y) {
    box(0, y, 1200, 310, paper);
    for (let i = 0; i < 3; i++) {
      let x = 24 + i * 389;
      box(x, y + 23, 374, 264, [lilac, ink, orange][i], 20);
      label(
        ["Pure analog", "16-step sequencer", "Made to move"][i],
        x + 24,
        y + 67,
        26,
        i === 1 ? paper : ink,
        700,
      );
      label("↗", x + 318, y + 67, 26, i === 1 ? paper : ink);
      if (!i)
        for (let j = 0; j < 34; j++) {
          let h = 36 + Math.sin(j * 0.35) * 31;
          box(x + 35 + j * 9, y + 179 - h, 6, h * 2, ink, 4);
        }
      if (i === 1)
        for (let j = 0; j < 32; j++)
          box(
            x + 42 + (j % 8) * 37,
            y + 110 + Math.floor(j / 8) * 36,
            29,
            28,
            [0, 5, 11, 14, 18, 20, 25, 31].includes(j) ? lime : "#414145",
            5,
          );
      if (i === 2)
        for (let j = 0; j < 10; j++) {
          c.beginPath();
          c.ellipse(x + 104 + j * 18, y + 178, 53, 78, 0.52, 0, 7);
          c.strokeStyle = ink;
          c.lineWidth = 4;
          c.stroke();
        }
    }
  }
  function snap(id, name) {
    return { id, name, src: el.toDataURL(), w: 1200, h: 810 };
  }
  box(0, 0, 1200, 810, lilac);
  nav("Tempo", paper, ink);
  label("Shape your", 54, 322, 112);
  label("sound.", 54, 425, 112);
  synth(891, 385, 0.9, 0.18);
  box(0, 653, 1200, 157, ink);
  label("Explore the collection     ↗", 52, 747, 39, paper);
  const a = snap("a", "Tempo studio");
  box(0, 0, 1200, 810, "#f6ebcf");
  nav("Pulse", ink, paper);
  label("●   NEW   /   POCKET 01", 54, 173, 17, ink, 700, "monospace");
  c.letterSpacing = "-7px";
  label("Pocket", 45, 301, 124);
  label("groove.", 45, 410, 124);
  c.letterSpacing = "0px";
  label("A tiny synth for big ideas.", 54, 469, 27, ink, 400);
  box(53, 510, 235, 64, ink, 35);
  label("Shop now      ↗", 86, 551, 23, paper);
  synth(870, 351, 1.02, -0.18);
  box(0, 636, 1200, 174, orange);
  label("Turn it up.   ✳   Turn it up.   ✳", 20, 755, 88);
  const b = snap("b", "Pulse launch");
  box(0, 0, 1200, 810, ink);
  nav("Oscillo", ink, paper);
  label("In the loop.", 49, 246, 108, paper);
  label("Tools for the studio and beyond.", 55, 309, 28, lime);
  for (let i = 0; i < 5; i++)
    knob(830 + (i % 3) * 122, 210 + Math.floor(i / 3) * 126, 53);
  tiles(410);
  box(0, 720, 1200, 90, lime);
  label("Subscribe to our newsletter   →", 49, 777, 28);
  const d = snap("d", "Oscillo features");
  function block(ref, name, intent, top, y, h, note) {
    return {
      id: "block" + ref,
      ref,
      name,
      intent,
      note,
      locked: ref === "a",
      crop: rect(0, top, 1200, h),
      ...rect(0, y, 1200, h),
    };
  }
  return {
    ...blank(),
    title: "Pocket synth",
    goal: "Build a responsive product page for a portable synthesizer. Keep the navigation compact and stack the features on small screens.",
    h: 946,
    refs: [a, b, d],
    blocks: [
      block(
        "a",
        "Navigation",
        "keep",
        0,
        0,
        94,
        "Keep the logo and the simple bag link.",
      ),
      block(
        "b",
        "Hero section",
        "modify",
        94,
        94,
        542,
        "Keep the oversized type. Change the CTA to “Try the synth” and open a playable demo.",
      ),
      block(
        "d",
        "Feature cards",
        "use",
        410,
        636,
        310,
        "Use three bold cards with matching icon styles.",
      ),
    ],
  };
}
