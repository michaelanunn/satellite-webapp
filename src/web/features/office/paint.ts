import { DESKS, FLOOR_H, FLOOR_W, type Actor, type Facing } from "@/lib/core/office";

/** All the art is filled rectangles, so a pen only needs to know how to draw one. */
export type Pen = (x: number, y: number, w: number, h: number, color: string) => void;

/** The art has two pixels for every step on the floor. Everything below is in art pixels. */
export const DETAIL = 2;
export const ART_W = FLOOR_W * DETAIL;
export const ART_H = FLOOR_H * DETAIL;

type Style = "short" | "bob" | "bun" | "curly" | "cap" | "long";
interface Look {
  skin: string;
  hair: string;
  shirt: string;
  trousers: string;
  style: Style;
}
const look = (skin: string, hair: string, shirt: string, trousers: string, style: Style): Look => ({
  skin,
  hair,
  shirt,
  trousers,
  style,
});

export const LOOKS: readonly Look[] = [
  look("#f2c5a0", "#6b3a28", "#7c5ce0", "#2c3350", "bob"),
  look("#a96c48", "#2a2028", "#2a9d86", "#3b3044", "short"),
  look("#f6d4b6", "#dfa244", "#e2646f", "#2a4060", "bun"),
  look("#7d4e36", "#2a2026", "#e8ab42", "#33415c", "curly"),
  look("#e3ad84", "#2f3d5e", "#4685d8", "#423450", "long"),
  look("#f3caaa", "#b5503a", "#d9dfec", "#2b3a4a", "cap"),
];
export const YOU = look("#ecbd94", "#4a2f34", "#2b2f3d", "#20232e", "short");

const INK = "#171a22";
const SHADOW = "#0a0d1444";

/** Makes a colour lighter (above 0) or darker (below 0). */
const tones = new Map<string, string>();
function tone(color: string, amount: number): string {
  const key = color + amount;
  const known = tones.get(key);
  if (known) return known;
  const to = amount > 0 ? 255 : 12;
  const made = `#${[1, 3, 5]
    .map((at) => {
      const from = parseInt(color.slice(at, at + 2), 16);
      return Math.round(from + (to - from) * Math.abs(amount))
        .toString(16)
        .padStart(2, "0");
    })
    .join("")}`;
  tones.set(key, made);
  return made;
}

/** A repeatable scatter, so wood grain and stars never move between frames. */
function noise(n: number): number {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

function round(pen: Pen, x: number, y: number, w: number, h: number, color: string, r: number) {
  const inset = (i: number) => Math.round(r - Math.sqrt(r * r - (r - i - 0.5) ** 2));
  for (let i = 0; i < r; i++) {
    const cut = inset(i);
    pen(x + cut, y + i, w - cut * 2, 1, color);
    pen(x + cut, y + h - 1 - i, w - cut * 2, 1, color);
  }
  pen(x, y + r, w, h - r * 2, color);
}

/** A solid thing: dark outline, lit from above, darker underneath. */
function block(pen: Pen, x: number, y: number, w: number, h: number, color: string, r = 1) {
  round(pen, x - 1, y - 1, w + 2, h + 2, INK, r + 1);
  round(pen, x, y, w, h, color, r);
  pen(x + r, y, w - r * 2, 1, tone(color, 0.28));
  pen(x + r, y + h - 1, w - r * 2, 1, tone(color, -0.3));
}

function ellipse(pen: Pen, cx: number, cy: number, rx: number, ry: number, color: string) {
  for (let dy = -ry; dy < ry; dy++) {
    const half = Math.round(rx * Math.sqrt(1 - ((dy + 0.5) / ry) ** 2));
    if (half > 0) pen(cx - half, cy + dy, half * 2, 1, color);
  }
}

function line(pen: Pen, x1: number, y1: number, x2: number, y2: number, color: string, size = 1) {
  const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
  for (let i = 0; i <= steps; i++)
    pen(
      Math.round(x1 + ((x2 - x1) * i) / steps),
      Math.round(y1 + ((y2 - y1) * i) / steps),
      size,
      size,
      color,
    );
}

function glow(pen: Pen, cx: number, cy: number, rx: number, ry: number, color: string) {
  for (let i = 1; i <= 5; i++)
    ellipse(pen, cx, cy, Math.round((rx * i) / 5), Math.round((ry * i) / 5), `${color}0c`);
}

// --- Rooms -------------------------------------------------------------------------------------

function woodFloor(pen: Pen, x: number, y: number, w: number, h: number, base: string) {
  const planks = [base, tone(base, 0.06), tone(base, -0.06), tone(base, 0.11)];
  const seam = tone(base, -0.3);
  for (let row = 0; row * 10 < h; row++) {
    const top = y + row * 10;
    const tall = Math.min(10, y + h - top);
    let at = -Math.floor(noise(row + 3) * 40);
    for (let i = 0; at < w; i++) {
      const long = 38 + Math.floor(noise(row * 17 + i) * 34);
      const from = Math.max(0, at);
      const to = Math.min(w, at + long);
      if (to > from) {
        pen(x + from, top, to - from, tall, planks[Math.floor(noise(row * 7 + i * 3) * 4)]!);
        pen(x + from, top, 1, tall, seam);
        if (tall > 6 && to - from > 26) {
          const grain = Math.floor(noise(row * 5 + i) * 10);
          pen(x + from + 5 + grain, top + 4, 12, 1, tone(base, -0.11));
          pen(x + from + 9 + grain, top + 7, 7, 1, tone(base, 0.16));
        }
      }
      at += long;
    }
    pen(x, top, w, 1, seam);
  }
}

function tileFloor(pen: Pen, x: number, y: number, w: number, h: number, base: string) {
  const size = 22;
  for (let ty = 0; ty < h; ty += size)
    for (let tx = 0; tx < w; tx += size) {
      const tw = Math.min(size, w - tx);
      const th = Math.min(size, h - ty);
      const n = noise(tx * 3.7 + ty * 1.3 + x);
      pen(x + tx, y + ty, tw, th, tone(base, (n - 0.5) * 0.12));
      pen(x + tx, y + ty, tw, 1, tone(base, -0.42));
      pen(x + tx, y + ty, 1, th, tone(base, -0.42));
      pen(x + tx + 1, y + ty + 1, tw - 1, 1, tone(base, 0.1));
      if (n > 0.82 && tw > 16 && th > 16)
        line(pen, x + tx + 6, y + ty + 7, x + tx + 11, y + ty + 13, tone(base, -0.22));
    }
}

/** The far wall of a room, 48 tall, with a skirting board where it meets the floor. */
function backWall(pen: Pen, x: number, y: number, w: number, face: string, trim: string) {
  for (let i = 0; i < 6; i++) pen(x, y + i * 8, w, 8, tone(face, 0.05 - i * 0.025));
  pen(x, y, w, 3, "#00000030");
  pen(x, y + 40, w, 8, trim);
  pen(x, y + 40, w, 1, tone(trim, 0.25));
  pen(x, y + 47, w, 1, INK);
  pen(x, y + 48, w, 3, "#00000038");
  pen(x, y + 51, w, 3, "#0000001c");
}

function roomFrame(pen: Pen, x: number, y: number, w: number, h: number) {
  pen(x - 3, y - 3, w + 6, h + 6, "#4b5866");
  pen(x - 2, y - 2, w + 4, h + 4, INK);
}

function roomShade(pen: Pen, x: number, y: number, w: number, h: number) {
  for (let i = 0; i < 4; i++) {
    pen(x, y, 3 + i * 4, h, "#0000000c");
    pen(x + w - 3 - i * 4, y, 3 + i * 4, h, "#0000000c");
    pen(x, y + h - 2 - i * 3, w, 2 + i * 3, "#0000000c");
  }
}

function skyWindow(pen: Pen, x: number, y: number, w: number, h: number, seed: number) {
  block(pen, x - 3, y - 3, w + 6, h + 6, "#5a6673");
  pen(x, y, w, h, "#10142b");
  pen(x, y + Math.floor(h / 2), w, Math.ceil(h / 2), "#1a1d41");
  pen(x, y + h - 6, w, 6, "#2a2759");
  for (let i = 0; i < w / 3; i++)
    pen(
      x + Math.floor(noise(seed + i) * (w - 1)),
      y + Math.floor(noise(seed + i + 50) * (h - 2)),
      1,
      1,
      i % 3 ? "#8d93cf" : "#fff3d6",
    );
}

function planet(pen: Pen, x: number, y: number, r: number) {
  ellipse(pen, x, y, r, r, "#6d48c9");
  ellipse(pen, x - 1, y - 1, r - 1, r - 1, "#8b65e6");
  ellipse(
    pen,
    x - Math.ceil(r / 3),
    y - Math.ceil(r / 3),
    Math.ceil(r / 2),
    Math.ceil(r / 3),
    "#b294fa",
  );
}

function picture(pen: Pen, x: number, y: number, w: number, h: number, seed: number) {
  block(pen, x, y, w, h, "#70452f");
  const sky = ["#8ecbd8", "#f0b783", "#a99be0"][seed % 3]!;
  pen(x + 3, y + 3, w - 6, h - 6, sky);
  ellipse(pen, x + w - 9, y + 8, 3, 3, "#fff0c4");
  for (let i = 0; i < w - 6; i++) {
    const hill = 4 + Math.round(Math.sin((i + seed * 5) / 4) * 2);
    pen(x + 3 + i, y + h - 3 - hill, 1, hill, ["#4d8f62", "#9c5a55", "#4f5aa2"][seed % 3]!);
  }
}

function rug(pen: Pen, x: number, y: number, w: number, h: number, main: string, accent: string) {
  for (let i = 2; i < h - 1; i += 3) {
    pen(x - 3, y + i, 3, 1, tone(main, 0.3));
    pen(x + w, y + i, 3, 1, tone(main, 0.3));
  }
  pen(x, y, w, h, tone(main, -0.35));
  pen(x + 1, y + 1, w - 2, h - 2, main);
  pen(x + 4, y + 4, w - 8, 1, accent);
  pen(x + 4, y + h - 5, w - 8, 1, accent);
  pen(x + 4, y + 4, 1, h - 8, accent);
  pen(x + w - 5, y + 4, 1, h - 8, accent);
  // A row of woven diamonds.
  const r = Math.max(4, Math.min(14, Math.floor(h / 2) - 9));
  const cy = y + Math.floor(h / 2);
  for (let cx = x + r + 10; cx + r + 8 < x + w; cx += r * 2 + 4)
    for (let i = 0; i <= r; i++)
      for (const [px, py] of [
        [cx - i, cy - r + i],
        [cx + i, cy - r + i],
        [cx - i, cy + r - i],
        [cx + i, cy + r - i],
      ] as const)
        pen(px, py, 2, 1, accent);
}

function door(pen: Pen, x: number, y: number, color: string) {
  block(pen, x, y, 30, 38, tone(color, -0.25));
  pen(x + 3, y + 3, 24, 35, color);
  for (const top of [y + 6, y + 21]) {
    pen(x + 6, top, 18, 12, tone(color, -0.2));
    pen(x + 7, top + 1, 17, 11, tone(color, 0.06));
  }
  pen(x + 22, y + 19, 3, 2, "#d9dee6");
}

/** An opening in a side wall, with its door slid up out of the way. */
function doorway(pen: Pen, x: number, y: number, floor: string) {
  pen(x - 1, y, 14, 44, floor);
  pen(x - 1, y, 14, 3, "#00000055");
  for (let i = 8; i < 44; i += 10) pen(x - 1, y + i, 14, 1, tone(floor, -0.3));
  block(pen, x, y - 32, 12, 32, "#8a5737");
  pen(x + 3, y - 28, 6, 24, "#6d4129");
  pen(x + 4, y - 27, 5, 23, "#9d6743");
  pen(x - 1, y + 44, 14, 2, INK);
}

/** Everything that never moves and never hides anyone. */
export function paintBackdrop(pen: Pen) {
  pen(0, 0, ART_W, ART_H, "#121822");
  for (const [x, y, w, h] of [
    [300, 68, 104, 424],
    [4, 4, 304, 488],
    [396, 4, 400, 488],
  ] as const) {
    pen(x, y, w, h, INK);
    pen(x + 1, y + 1, w - 2, h - 2, "#3a4551");
    pen(x + 3, y + 3, w - 6, h - 6, "#2a333e");
  }
  pen(303, 74, 8, 410, "#2a333e");
  pen(393, 74, 8, 410, "#2a333e");

  // Your office.
  roomFrame(pen, 16, 16, 280, 220);
  woodFloor(pen, 16, 64, 280, 172, "#c98a52");
  backWall(pen, 16, 16, 280, "#e4e0d8", "#f2eee6");
  pen(26, 42, 78, 4, "#8a5737");
  pen(26, 46, 78, 1, INK);
  for (const [x, metal] of [
    [32, "#e6b03c"],
    [52, "#cfd6e2"],
    [72, "#e6b03c"],
  ] as const) {
    ellipse(pen, x + 6, 29, 8, 4, tone(metal, -0.25));
    block(pen, x + 1, 25, 10, 8, metal);
    pen(x + 3, 26, 2, 5, tone(metal, 0.6));
    pen(x + 5, 34, 2, 4, tone(metal, -0.2));
    pen(x + 2, 38, 8, 4, "#5d3826");
  }
  for (let i = 0; i < 4; i++)
    pen(
      89 + i * 3,
      31 + (i % 2) * 2,
      3,
      11 - (i % 2) * 2,
      ["#b8504e", "#4f7fb5", "#5a9a6a", "#d79b42"][i]!,
    );
  picture(pen, 114, 23, 26, 20, 0);
  skyWindow(pen, 156, 21, 92, 30, 3);
  planet(pen, 222, 35, 9);
  line(pen, 207, 39, 237, 31, "#f0c060");
  pen(201, 21, 2, 30, "#5a6673");
  rug(pen, 148, 122, 126, 72, "#d9cbb0", "#a88f6d");

  // The lounge.
  roomFrame(pen, 16, 252, 280, 228);
  woodFloor(pen, 16, 300, 280, 180, "#b9743c");
  backWall(pen, 16, 252, 280, "#e0c398", "#8d5a38");
  pen(26, 274, 88, 3, "#8a5737");
  pen(26, 277, 88, 1, INK);
  for (let i = 0; i < 6; i++) {
    const mug = ["#eceff4", "#7c5ce0", "#e8ab42", "#eceff4", "#2a9d86", "#e2646f"][i]!;
    block(pen, 30 + i * 14, 266, 7, 7, mug);
    pen(38 + i * 14, 268, 2, 3, mug);
  }
  block(pen, 122, 262, 24, 30, "#70452f");
  pen(125, 265, 18, 24, "#2b3430");
  for (let i = 0; i < 6; i++) pen(128, 268 + i * 3, 6 + Math.floor(noise(i) * 7), 1, "#cfd8cf");
  picture(pen, 166, 262, 24, 20, 1);
  picture(pen, 198, 265, 18, 16, 2);
  picture(pen, 224, 262, 24, 20, 0);
  rug(pen, 156, 360, 108, 52, "#3f7570", "#8dbdb0");

  // The corridor, with the elevator new people arrive in.
  roomFrame(pen, 308, 80, 88, 400);
  tileFloor(pen, 308, 128, 88, 360, "#46535f");
  backWall(pen, 308, 80, 88, "#7c8893", "#4b5762");
  block(pen, 325, 86, 54, 42, "#39434e");
  pen(329, 91, 22, 37, "#9aa6b3");
  pen(353, 91, 22, 37, "#8d99a6");
  pen(331, 93, 3, 33, "#b9c3cd");
  pen(355, 93, 3, 33, "#abb6c1");
  pen(351, 91, 2, 37, INK);
  pen(347, 87, 10, 2, "#6fd08c");
  for (const [x, y] of [
    [330, 150],
    [374, 216],
    [330, 282],
    [374, 348],
    [330, 414],
  ] as const) {
    pen(x + 1, y - 21, 20, 20, "#55636f");
    pen(x + 3, y - 19, 16, 16, "#3c4853");
    for (let i = 0; i < 6; i++) {
      pen(x + 11 - i, y - 17 + i, i * 2, 1, "#6c7b88");
      pen(x + 11 - i, y - 6 - i, i * 2, 1, "#6c7b88");
    }
  }

  // The build floor.
  roomFrame(pen, 408, 16, 376, 220);
  tileFloor(pen, 408, 64, 376, 172, "#515863");
  backWall(pen, 408, 16, 376, "#6d7883", "#414b56");
  for (let x = 502; x < 784; x += 94) pen(x, 19, 1, 37, "#56616c");
  skyWindow(pen, 428, 23, 62, 24, 21);
  skyWindow(pen, 702, 23, 62, 24, 44);

  // The meeting room.
  roomFrame(pen, 408, 252, 376, 228);
  woodFloor(pen, 408, 300, 376, 180, "#a4602f");
  backWall(pen, 408, 252, 376, "#cdb48c", "#7c4d30");
  door(pen, 446, 262, "#96592f");
  door(pen, 716, 262, "#96592f");
  rug(pen, 488, 340, 216, 112, "#4c5577", "#7f8ab3");

  doorway(pen, 296, 168, "#c98a52");
  doorway(pen, 396, 168, "#515863");
  doorway(pen, 296, 392, "#b9743c");
  doorway(pen, 396, 392, "#a4602f");

  roomShade(pen, 16, 16, 280, 220);
  roomShade(pen, 16, 252, 280, 228);
  roomShade(pen, 308, 80, 88, 400);
  roomShade(pen, 408, 16, 376, 220);
  roomShade(pen, 408, 252, 376, 228);
  glow(pen, 150, 130, 120, 84, "#ffe2ad");
  glow(pen, 218, 336, 76, 60, "#ffd27a");
  glow(pen, 596, 370, 150, 90, "#ffdba0");
  for (const { x, y } of DESKS) glow(pen, x * 2, y * 2 - 42, 56, 34, "#7fc4ff");
}

// --- Furniture ---------------------------------------------------------------------------------

function plant(pen: Pen, x: number, y: number) {
  ellipse(pen, x, y - 1, 11, 3, SHADOW);
  block(pen, x - 7, y - 14, 14, 13, "#b5653f", 2);
  block(pen, x - 8, y - 16, 16, 4, "#c97a50");
  pen(x - 5, y - 11, 2, 8, "#d18a61");
  const leaf = (dx: number, dy: number, color: string) => {
    for (const [grow, shade] of [
      [1, "#173524"],
      [0, color],
    ] as const)
      for (let i = 0; i <= 8; i++) {
        const fat = Math.round(Math.sin(((i + 1) / 10) * Math.PI) * 2) + 1 + grow;
        ellipse(
          pen,
          Math.round(x + (dx * i) / 8),
          Math.round(y - 16 + (dy * i) / 8 - Math.sin((i / 8) * Math.PI) * 3),
          fat,
          fat,
          shade,
        );
      }
    line(
      pen,
      x,
      y - 18,
      Math.round(x + dx * 0.7),
      Math.round(y - 18 + dy * 0.7),
      tone(color, 0.25),
    );
  };
  leaf(-13, -6, "#357a48");
  leaf(13, -6, "#357a48");
  leaf(-10, -16, "#47975a");
  leaf(10, -17, "#3f8a51");
  leaf(-3, -23, "#58ad68");
  leaf(4, -11, "#58ad68");
}

function chairBase(pen: Pen, x: number, y: number) {
  ellipse(pen, x, y + 2, 13, 4, SHADOW);
  pen(x - 1, y - 8, 3, 8, "#3a4150");
  line(pen, x, y - 1, x - 10, y + 2, INK, 2);
  line(pen, x, y - 1, x + 10, y + 2, INK, 2);
  line(pen, x, y - 1, x - 4, y + 4, INK, 2);
  line(pen, x, y - 1, x + 4, y + 4, INK, 2);
}

function chair(pen: Pen, x: number, y: number) {
  chairBase(pen, x, y);
  block(pen, x - 11, y - 29, 22, 20, "#343b49", 4);
  round(pen, x - 8, y - 26, 16, 13, "#414a5a", 3);
  pen(x - 5, y - 25, 10, 1, "#5d687b");
  pen(x - 13, y - 14, 3, 6, INK);
  pen(x + 10, y - 14, 3, 6, INK);
}

/** What is on a screen: code, a shape being modelled, a page layout or a chart. */
function screen(pen: Pen, x: number, y: number, w: number, h: number, kind: number, t: number) {
  pen(x, y, w, h, ["#14202e", "#cfeaf5", "#f2f0fa", "#171d33"][kind]!);
  if (kind === 0) {
    const scroll = Math.floor(t * 2);
    for (let row = 0; row * 3 + 2 < h; row++) {
      const n = noise(row + scroll);
      const indent = 2 + Math.floor(noise(row + scroll + 0.5) * 4);
      pen(
        x + indent,
        y + 2 + row * 3,
        Math.max(3, Math.floor(n * (w - indent - 2))),
        1,
        ["#b294fa", "#7ddf9a", "#f0c060", "#7cc4f5"][Math.floor(n * 40) % 4]!,
      );
    }
  } else if (kind === 1) {
    const cx = x + Math.floor(w / 2);
    const cy = y + Math.floor(h / 2);
    const turn = Math.round(Math.sin(t) * 3);
    for (const [x1, y1, x2, y2] of [
      [cx - 7, cy - 3, cx + turn, cy - 6],
      [cx + turn, cy - 6, cx + 7, cy - 3],
      [cx + 7, cy - 3, cx - turn, cy],
      [cx - turn, cy, cx - 7, cy - 3],
      [cx - 7, cy - 3, cx - 7, cy + 4],
      [cx + 7, cy - 3, cx + 7, cy + 4],
      [cx - turn, cy, cx - turn, cy + 7],
      [cx - 7, cy + 4, cx - turn, cy + 7],
      [cx - turn, cy + 7, cx + 7, cy + 4],
    ] as const)
      line(pen, x1, y1, x2, y2, "#7c5ce0");
  } else if (kind === 2) {
    pen(x, y, w, 3, "#7c5ce0");
    pen(x + 2, y + 5, 6, h - 7, "#c9c3e6");
    pen(x + 10, y + 5, w - 12, 5, "#f0a6a0");
    pen(x + 10, y + 12, Math.max(2, Math.floor((w - 12) * ((t / 4) % 1))), 2, "#8d93cf");
  } else {
    for (let i = 0; i * 4 + 4 < w; i++) {
      const bar = 3 + Math.floor((0.5 + Math.sin(i * 1.7 + t) / 2) * (h - 7));
      pen(x + 2 + i * 4, y + h - 1 - bar, 3, bar, i % 3 === 1 ? "#f0c060" : "#62a8ee");
    }
  }
}

/** A desk seen from the chair side, with a bank of three monitors along the back. */
function desk(pen: Pen, x: number, y: number, seed: number, active: boolean, t: number) {
  const top = y - 48;
  pen(x - 46, y - 14, 92, 5, SHADOW);
  for (const leg of [x - 44, x + 40]) pen(leg, top + 16, 4, 20, INK);
  block(pen, x - 18, top + 16, 34, 12, "#39414d");
  block(pen, x + 21, top + 17, 18, 18, "#9a623b");
  for (let i = 0; i < 3; i++) {
    pen(x + 21, top + 22 + i * 6, 18, 1, "#5d3826");
    pen(x + 28, top + 19 + i * 5, 4, 1, "#d8b184");
  }
  block(pen, x - 40, top + 18, 12, 17, "#2b323d");
  pen(x - 37, top + 21, 6, 1, "#55606f");
  if (active) pen(x - 37, top + 30, 2, 1, "#6fd08c");
  block(pen, x - 46, top, 92, 16, "#b87442");
  pen(x - 46, top + 12, 92, 4, "#8f5630");
  pen(x - 46, top + 12, 92, 1, "#6d4025");
  pen(x - 30, top + 4, 16, 1, "#cb8a57");
  pen(x + 12, top + 9, 20, 1, "#a5653a");

  const kinds = [
    [0, 1, 3],
    [3, 0, 0],
    [2, 1, 2],
  ][seed % 3]!;
  const monitor = (left: number, up: number, w: number, kind: number) => {
    pen(left + w / 2 - 2, up + 19, 4, 5, "#2b323d");
    pen(left + w / 2 - 6, up + 23, 12, 2, INK);
    block(pen, left, up, w, 20, "#2b323d");
    if (active) screen(pen, left + 2, up + 2, w - 4, 16, kind, t + seed);
    else {
      pen(left + 2, up + 2, w - 4, 16, "#1a202a");
      line(pen, left + w - 10, up + 4, left + w - 15, up + 11, "#2c3542");
    }
  };
  monitor(x - 42, top - 18, 26, kinds[0]!);
  monitor(x + 16, top - 18, 26, kinds[2]!);
  monitor(x - 15, top - 22, 30, kinds[1]!);

  block(pen, x - 12, top + 5, 24, 5, "#39414d");
  for (let i = 0; i < 7; i++) pen(x - 10 + i * 3, top + 7, 2, 1, "#77839a");
  block(pen, x + 17, top + 6, 4, 4, "#39414d");
  const mug = ["#e2646f", "#eceff4", "#2a9d86"][seed % 3]!;
  block(pen, x - 33, top + 3, 6, 6, mug);
  pen(x - 32, top + 4, 4, 1, "#4a2c1d");
  pen(x + 29, top + 5, 9, 5, "#f0ede4");
  pen(x + 31, top + 7, 5, 1, "#a8adb8");
}

function yourDesk(pen: Pen, t: number) {
  pen(34, 150, 104, 6, SHADOW);
  block(pen, 36, 116, 98, 18, "#8c4c33", 2);
  pen(42, 120, 30, 1, "#a8664a");
  pen(92, 125, 26, 1, "#743c28");
  block(pen, 38, 134, 94, 18, "#6d3a28");
  for (const x of [42, 102]) {
    pen(x, 137, 26, 12, "#4f281c");
    pen(x + 1, 138, 25, 11, "#7d4631");
    pen(x + 11, 143, 5, 2, "#e6b03c");
  }
  block(pen, 74, 137, 22, 12, "#e6b03c");
  planet(pen, 85, 143, 4);
  block(pen, 40, 92, 28, 24, "#2b323d");
  screen(pen, 43, 95, 22, 18, 3, t * 0.7);
  pen(50, 117, 8, 3, INK);
  block(pen, 76, 118, 18, 7, "#8d99a6");
  block(pen, 112, 112, 7, 8, "#eceff4");
  pen(120, 114, 2, 4, "#eceff4");
  pen(98, 120, 11, 7, "#f0ede4");
  pen(100, 122, 6, 1, "#a8adb8");
}

function telescope(pen: Pen) {
  ellipse(pen, 276, 112, 14, 4, SHADOW);
  line(pen, 275, 90, 264, 112, "#5d3826", 2);
  line(pen, 275, 90, 286, 112, "#5d3826", 2);
  line(pen, 275, 90, 275, 114, "#7d4b30", 2);
  line(pen, 260, 70, 286, 92, INK, 9);
  line(pen, 261, 71, 285, 91, "#cf9f3e", 7);
  line(pen, 263, 72, 283, 89, "#f2cf7c", 2);
  ellipse(pen, 264, 74, 6, 6, INK);
  ellipse(pen, 264, 74, 4, 4, "#7cc4f5");
}

function meetingTable(pen: Pen) {
  ellipse(pen, 596, 410, 80, 24, SHADOW);
  block(pen, 580, 400, 32, 18, "#2b323d");
  ellipse(pen, 596, 395, 78, 27, INK);
  ellipse(pen, 596, 394, 77, 26, "#3a3f4b");
  ellipse(pen, 596, 389, 77, 26, INK);
  ellipse(pen, 596, 389, 76, 25, "#565d6c");
  ellipse(pen, 596, 387, 72, 21, "#626a7a");
  // Plans spread out in the middle.
  block(pen, 568, 378, 56, 22, "#efe6cf");
  pen(571, 381, 15, 7, "#9cd0e6");
  pen(571, 390, 15, 7, "#b9dca8");
  pen(589, 381, 32, 2, "#7c5ce0");
  for (let i = 0; i < 4; i++) pen(589, 386 + i * 3, 14 + ((i * 7) % 15), 1, "#9a937f");
  block(pen, 538, 383, 17, 9, "#8d99a6");
  block(pen, 638, 384, 17, 9, "#8d99a6");
  block(pen, 630, 370, 6, 6, "#e2646f");
  block(pen, 557, 372, 6, 6, "#eceff4");
}

function sofa(pen: Pen) {
  pen(160, 346, 94, 6, SHADOW);
  for (const x of [166, 244]) pen(x, 345, 4, 5, INK);
  block(pen, 164, 306, 42, 28, "#35685f", 5);
  block(pen, 208, 306, 42, 28, "#35685f", 5);
  pen(170, 309, 30, 1, "#5b978a");
  pen(214, 309, 30, 1, "#5b978a");
  block(pen, 168, 330, 38, 14, "#417b70", 3);
  block(pen, 208, 330, 38, 14, "#417b70", 3);
  block(pen, 158, 318, 11, 28, "#2f5d55", 4);
  block(pen, 245, 318, 11, 28, "#2f5d55", 4);
  block(pen, 171, 317, 13, 13, "#a3603d", 3);
  block(pen, 230, 317, 13, 13, "#d79b42", 3);
}

function coffeeBar(pen: Pen, t: number) {
  pen(18, 322, 120, 6, SHADOW);
  block(pen, 18, 306, 114, 18, "#7c4a2e");
  for (const x of [22, 50, 78, 105]) {
    pen(x, 309, 23, 12, "#55301f");
    pen(x + 1, 310, 22, 11, "#8d5736");
    pen(x + 10, 312, 4, 1, "#e0c398");
  }
  block(pen, 16, 296, 118, 10, "#c28850", 1);
  pen(22, 300, 40, 1, "#d6a06a");
  // Espresso machine.
  block(pen, 36, 276, 34, 24, "#a9b3bf", 2);
  block(pen, 36, 276, 34, 7, "#cfd6de", 1);
  pen(40, 286, 26, 10, "#2b323d");
  pen(45, 285, 4, 5, "#77839a");
  pen(57, 285, 4, 5, "#77839a");
  pen(44, 292, 6, 4, "#eceff4");
  pen(40, 279, 2, 2, "#6fd08c");
  pen(63, 279, 2, 2, "#e2646f");
  for (let i = 0; i < 3; i++) {
    const rise = Math.floor(t * 5 + i * 4) % 12;
    pen(46 + Math.round(Math.sin(rise / 2 + i)), 290 - rise, 1, 2, "#ffffff66");
  }
  block(pen, 82, 284, 11, 15, "#39414d", 2);
  pen(84, 286, 7, 5, "#80502f");
  block(pen, 102, 292, 7, 7, "#eceff4");
  block(pen, 115, 286, 11, 13, "#c9a06b");
  pen(117, 290, 7, 4, "#7c4a2e");
}

function pingPong(pen: Pen, t: number) {
  pen(56, 448, 78, 6, SHADOW);
  for (const x of [58, 128]) pen(x, 440, 3, 11, INK);
  block(pen, 54, 404, 80, 34, "#2f689f");
  pen(54, 404, 80, 1, "#eceff4");
  pen(54, 437, 80, 1, "#eceff4");
  pen(54, 404, 1, 34, "#eceff4");
  pen(133, 404, 1, 34, "#eceff4");
  pen(54, 420, 80, 1, "#7fabd4");
  pen(54, 438, 80, 4, "#1f4873");
  pen(92, 397, 3, 42, INK);
  pen(93, 398, 1, 40, "#dfe6ee");
  const swing = Math.abs(((t * 0.9) % 2) - 1);
  const bx = 62 + Math.round(swing * 62);
  pen(bx, 424, 3, 1, "#00000055");
  ellipse(pen, bx + 1, 416 - Math.round(Math.sin(swing * Math.PI) * 10), 2, 2, "#ffffff");
}

function lamp(pen: Pen, x: number, y: number) {
  ellipse(pen, x, y - 1, 9, 3, INK);
  ellipse(pen, x, y - 2, 7, 2, "#8a5737");
  pen(x - 1, y - 36, 3, 34, INK);
  pen(x, y - 36, 1, 34, "#c08a50");
  for (let i = 0; i < 17; i++) {
    const half = 6 + Math.floor(i / 3);
    pen(x - half - 1, y - 52 + i, half * 2 + 2, 1, INK);
    pen(x - half, y - 52 + i, half * 2, 1, i < 6 ? "#fff1c9" : "#ffdf9a");
  }
}

function wallScreens(pen: Pen, t: number) {
  // Task board on the build floor.
  block(pen, 548, 20, 96, 32, "#39414d");
  pen(551, 23, 90, 26, "#f0f2f6");
  ["#8d99a6", "#4f8fe0", "#e8a23a", "#45a873"].forEach((color, col) => {
    const x = 554 + col * 22;
    pen(x, 25, 18, 2, color);
    for (let row = 0; row < [2, 3, 1, 3][col]!; row++) {
      pen(x, 29 + row * 6, 18, 5, tone(color, 0.6));
      pen(x + 2, 31 + row * 6, 11, 1, color);
    }
  });
  // A satellite going round its planet in the meeting room.
  block(pen, 528, 255, 136, 42, "#2b323d");
  pen(531, 258, 130, 36, "#10142b");
  pen(531, 282, 130, 12, "#1d1f47");
  for (let i = 0; i < 34; i++)
    pen(
      532 + Math.floor(noise(i + 80) * 127),
      259 + Math.floor(noise(i + 120) * 33),
      1,
      1,
      i % 4 ? "#8d93cf" : "#fff3d6",
    );
  const angle = t * 0.7;
  const sx = 596 + Math.round(Math.cos(angle) * 46);
  const sy = 276 + Math.round(Math.sin(angle) * 11);
  const satellite = () => {
    pen(sx - 9, sy - 1, 6, 4, "#62a8ee");
    pen(sx + 4, sy - 1, 6, 4, "#62a8ee");
    pen(sx - 3, sy, 7, 1, "#a9b3bf");
    pen(sx - 2, sy - 3, 5, 7, "#eceff4");
    pen(sx - 1, sy - 2, 2, 2, "#e8a23a");
  };
  if (Math.sin(angle) < 0) satellite();
  planet(pen, 596, 276, 14);
  if (Math.sin(angle) >= 0) satellite();
}

// --- People ------------------------------------------------------------------------------------

/** One little person; `x`,`y` is the floor under their feet, in floor steps. */
export function paintPerson(
  pen: Pen,
  person: Look,
  at: { x: number; y: number; facing: Facing; sitting: boolean; walking: boolean },
  t: number,
  typing = false,
) {
  const x = Math.round(at.x * DETAIL);
  const ground = Math.round(at.y * DETAIL);
  const step = at.walking ? Math.floor(t * 8) % 4 : 0;
  const y = ground - (at.walking && step % 2 === 1 ? 1 : 0);
  const { facing } = at;
  const { skin, hair, shirt, trousers, style } = person;
  const side = facing === "left" || facing === "right";
  const front = facing === "right" ? 1 : -1;
  const leg = (left: number, lift: number) => {
    block(pen, left, y - 13, 6, 11 - lift, trousers);
    block(pen, left - 1, y - 3 - lift, 7, 3, "#3b2f33");
  };

  if (!at.sitting) {
    ellipse(pen, x, ground, 12, 3, SHADOW);
    if (side) {
      const stride = at.walking && step % 2 === 1 ? 4 : 0;
      leg(x - 3 - stride, 0);
      leg(x - 3 + stride, 0);
    } else {
      leg(x - 8, at.walking && step === 1 ? 3 : 0);
      leg(x + 2, at.walking && step === 3 ? 3 : 0);
    }
  }

  const body = y - 28;
  const sleeve = tone(shirt, -0.14);
  const arm = (left: number, top: number) => {
    block(pen, left, top, 5, 11, sleeve, 2);
    pen(left + 1, top + 9, 3, 3, skin);
  };
  if (side) {
    block(pen, x - 7, body, 14, 17, shirt, 3);
    pen(x - 5, body + 13, 10, 2, tone(shirt, -0.18));
    arm(x - 3 + (at.walking ? [0, 4, 0, -4][step]! * front : 0), body + 4);
  } else {
    const tap = typing ? Math.floor(t * 9) % 2 : 0;
    const reach = typing ? 4 : 0;
    arm(x - 13, body + 3 - reach - tap);
    arm(x + 8, body + 3 - reach + tap);
    block(pen, x - 9, body, 18, 17, shirt, 3);
    pen(x - 6, body + 13, 12, 2, tone(shirt, -0.18));
    if (facing === "down") {
      pen(x - 3, body, 6, 3, skin);
      pen(x - 1, body + 3, 2, 9, tone(shirt, -0.22));
    }
  }

  // Hair that hangs behind the head.
  const head = y - 48;
  if (style === "long" || style === "bob")
    block(pen, x - 13, head + 4, 26, style === "long" ? 26 : 20, tone(hair, -0.15), 5);
  if (style === "bun") block(pen, x - 5, head - 8, 10, 9, hair, 4);

  round(pen, x - 12, head - 2, 24, 25, INK, 8);
  round(pen, x - 11, head - 1, 22, 23, skin, 7);
  pen(x - 7, head + 20, 14, 1, tone(skin, -0.2));
  const shine = tone(hair, 0.25);

  if (facing === "up") {
    round(pen, x - 11, head - 1, 22, 21, hair, 7);
    pen(x - 6, head + 2, 9, 2, shine);
    for (const dx of [-6, -1, 4]) pen(x + dx, head + 10, 1, 7, tone(hair, -0.2));
  } else {
    const blink = Math.floor(t * 5 + at.x) % 19 === 0;
    const eye = (left: number) => {
      pen(left, head + (blink ? 13 : 10), 3, blink ? 1 : 5, INK);
      if (!blink) pen(left, head + 10, 1, 2, "#ffffff");
    };
    if (side) {
      eye(front > 0 ? x + 4 : x - 7);
      pen(front > 0 ? x + 6 : x - 9, head + 16, 3, 2, "#e8707044");
      pen(front > 0 ? x + 5 : x - 8, head + 18, 3, 1, tone(skin, -0.4));
      round(pen, x - 11, head - 1, 22, 9, hair, 4);
      round(pen, front > 0 ? x - 11 : x + 1, head + 1, 10, 16, hair, 4);
      pen(front > 0 ? x - 2 : x - 1, head + 12, 3, 4, tone(skin, -0.1));
    } else {
      eye(x - 7);
      eye(x + 4);
      pen(x - 9, head + 16, 3, 2, "#e8707044");
      pen(x + 6, head + 16, 3, 2, "#e8707044");
      pen(x - 2, head + 17, 4, 1, tone(skin, -0.4));
      round(pen, x - 11, head - 1, 22, 9, hair, 4);
      pen(x - 11, head + 6, 3, 5, hair);
      pen(x + 8, head + 6, 3, 5, hair);
      pen(x - 8, head + 7, 6, 2, hair);
      pen(x + 1, head + 7, 4, 1, hair);
    }
    pen(x - 6, head + 1, 9, 2, shine);
  }

  if (style === "curly") {
    for (const [dx, dy] of [
      [-10, 3],
      [-7, -2],
      [0, -4],
      [7, -2],
      [10, 3],
    ] as const)
      ellipse(pen, x + dx, head + dy, 6, 6, INK);
    for (const [dx, dy] of [
      [-10, 3],
      [-7, -2],
      [0, -4],
      [7, -2],
      [10, 3],
    ] as const) {
      ellipse(pen, x + dx, head + dy, 5, 5, hair);
      pen(x + dx - 2, head + dy - 3, 3, 1, shine);
    }
  } else if (style === "cap") {
    block(pen, x - 11, head - 3, 22, 9, "#7c5ce0", 4);
    pen(x - 6, head - 1, 8, 1, "#b294fa");
    if (facing === "down") block(pen, x - 10, head + 6, 20, 3, "#5d40bd");
    else if (side) block(pen, front > 0 ? x + 4 : x - 16, head + 5, 12, 3, "#5d40bd");
  } else if (style === "bob" || style === "long") {
    const drop = style === "long" ? 20 : 14;
    if (facing === "down") {
      pen(x - 12, head + 7, 3, drop, hair);
      pen(x + 9, head + 7, 3, drop, hair);
    } else if (facing === "up") {
      block(pen, x - 12, head + 8, 24, drop, hair, 4);
      pen(x - 11, head + 6, 22, 6, hair);
      pen(x - 5, head + 12, 1, drop - 7, tone(hair, -0.2));
      pen(x + 4, head + 12, 1, drop - 7, tone(hair, -0.2));
    }
  }
}

function bubble(pen: Pen, x: number, y: number, kind: "review" | "break", t: number) {
  if (kind === "review") {
    const top = y - 78 - Math.round(Math.abs(Math.sin(t * 3)) * 3);
    glow(pen, x, top + 9, 15, 15, "#ffc53d");
    block(pen, x - 3, top, 6, 12, "#ffc53d", 1);
    block(pen, x - 3, top + 15, 6, 5, "#ffc53d", 1);
    return;
  }
  block(pen, x + 13, y - 20, 7, 7, "#eceff4");
  pen(x + 21, y - 18, 2, 3, "#eceff4");
  for (let i = 0; i < 2; i++) {
    const rise = Math.floor(t * 5 + i * 5) % 9;
    pen(x + 15 + i * 2, y - 22 - rise, 1, 2, "#ffffff77");
  }
}

export interface FloorPerson {
  actor: Actor;
  look: number;
  desk: number;
  status: "planning" | "working" | "review" | "break";
  selected: boolean;
}

/** Furniture and people, back to front, so anyone behind a table is behind it. */
export function paintFloor(pen: Pen, people: readonly FloorPerson[], t: number) {
  wallScreens(pen, t);
  const atDesk = new Set(
    people.filter((p) => p.status === "working" && !p.actor.walking).map((p) => p.desk),
  );
  const items: { y: number; draw: () => void }[] = [
    ...DESKS.flatMap((seat, index) => [
      { y: seat.y - 7, draw: () => desk(pen, seat.x * 2, seat.y * 2, index, atDesk.has(index), t) },
      // In front of whoever sits in it, since they have their back to us.
      { y: seat.y + 0.5, draw: () => chair(pen, seat.x * 2, seat.y * 2) },
    ]),
    { y: 55, draw: () => block(pen, 71, 86, 30, 34, "#4a3a34", 5) },
    {
      y: 62,
      draw: () =>
        paintPerson(pen, YOU, { x: 43, y: 65, facing: "down", sitting: true, walking: false }, t),
    },
    { y: 76, draw: () => yourDesk(pen, t) },
    { y: 57, draw: () => telescope(pen) },
    ...[274, 298, 322].map((x) => ({ y: 180, draw: () => chair(pen, x * 2, 376) })),
    ...[274, 298, 322].map((x) => ({ y: 216.5, draw: () => chair(pen, x * 2, 434) })),
    { y: 204, draw: () => meetingTable(pen) },
    { y: 172, draw: () => sofa(pen) },
    { y: 162, draw: () => coffeeBar(pen, t) },
    { y: 225, draw: () => pingPong(pen, t) },
    { y: 166, draw: () => lamp(pen, 276, 346) },
    ...[
      [17, 114],
      [162, 142],
      [190, 142],
      [162, 236],
      [190, 236],
      [214, 168],
      [383, 168],
      [139, 236],
      [214, 236],
      [383, 236],
    ].map(([x, y]) => ({ y: y!, draw: () => plant(pen, x! * 2, y! * 2) })),
    ...people.map(({ actor, look: index, status, selected }) => ({
      y: actor.y,
      draw: () => {
        if (selected) {
          const ax = Math.round(actor.x * 2);
          const ay = Math.round(actor.y * 2);
          ellipse(pen, ax, ay + 1, 19, 7, "#ffc53d");
          ellipse(pen, ax, ay + 1, 16, 5, "#7a5c1c");
        }
        paintPerson(
          pen,
          LOOKS[index % LOOKS.length]!,
          actor,
          t,
          status === "working" && actor.sitting,
        );
      },
    })),
  ];
  items.sort((a, b) => a.y - b.y);
  for (const item of items) item.draw();
  for (const { actor, status } of people) {
    if (actor.walking) continue;
    if (status === "review" || status === "break")
      bubble(pen, Math.round(actor.x * 2), Math.round(actor.y * 2), status, t);
  }
}
