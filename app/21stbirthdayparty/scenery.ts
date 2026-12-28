import { INK, dark, light, makeCanvas, pixelText } from "./pixels";

/* ── World layout ──────────────────────────────────────────────
   Sizes are in "world pixels". The world is exactly as big as the screen, so
   the layout is worked out again whenever the window changes size. */

export const STALL_W = 112;
export const STALL_H = 86;
export const SIGN_W = 44;
export const SIGN_H = 46;
export const TV_W = 78;
export const TV_H = 58;

export type Rect = { x: number; y: number; w: number; h: number };
export type Table = { x: number; y: number };
export type Layout = {
  w: number; h: number; ground: number;
  stall: Rect; sign: Rect; tv: Rect | null; bikes: Rect | null;
  tables: Table[]; plants: { x: number; y: number }[];
};

export function makeLayout(w: number, h: number): Layout {
  const ground = Math.max(62, Math.min(96, Math.round(h * 0.23)));
  const base = ground + 26;
  const wide = w >= 320;
  const stall = { x: wide ? Math.round((w - STALL_W) / 2) : w - STALL_W - 2, y: base - STALL_H, w: STALL_W, h: STALL_H };
  const sign = { x: wide ? 12 : 3, y: ground + 14 - SIGN_H, w: SIGN_W, h: SIGN_H };
  const tv = wide ? { x: w - TV_W - 10, y: ground + 20 - TV_H, w: TV_W, h: TV_H } : null;
  const gap = stall.x - (sign.x + sign.w);
  const bikes = gap > 70 ? { x: sign.x + sign.w + Math.round((gap - 48) / 2), y: ground - 8, w: 48, h: 24 } : null;

  const top = base + 30, bottom = h - 22;
  const cols = Math.max(2, Math.floor((w - 16) / 88));
  const rows = Math.max(1, Math.round((bottom - top) / 62));
  const cw = (w - 16) / cols, rh = (bottom - top) / rows;
  const tables: Table[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      if ((r + c) % 2 === 0) tables.push({ x: Math.round(8 + cw * (c + 0.5)), y: Math.round(top + rh * (r + 0.62)) });

  const plants = [{ x: w - 9, y: h - 5 }, { x: 9, y: h - 5 }];
  if (wide) plants.push({ x: stall.x - 9, y: base }, { x: stall.x + STALL_W + 9, y: base });
  return { w, h, ground, stall, sign, tv, bikes, tables, plants };
}

type Ctx = CanvasRenderingContext2D;
const R = (c: Ctx, x: number, y: number, w: number, h: number, col: string) => {
  c.fillStyle = col;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
/* Outlined box */
const B = (c: Ctx, x: number, y: number, w: number, h: number, col: string) => {
  R(c, x, y, w, h, INK);
  R(c, x + 1, y + 1, w - 2, h - 2, col);
};
/* Hard-edged ellipse, row by row */
export function oval(c: Ctx, cx: number, cy: number, rx: number, ry: number, col: string) {
  c.fillStyle = col;
  for (let y = -ry; y <= ry; y++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / (ry + 0.5)) ** 2)));
    c.fillRect(Math.round(cx) - half, Math.round(cy) + y, half * 2, 1);
  }
}
/* Same "random" numbers every time, so the scene does not change on resize. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

/* Everything that never moves, painted once. */
export function paintBackground(l: Layout): HTMLCanvasElement {
  const { c, ctx } = makeCanvas(l.w, l.h);
  const rnd = seeded(21);
  const g = l.ground;

  // dusk sky in dithered bands
  const sky = ["#2f2a5e", "#41367a", "#5c4691", "#8459a0", "#b56fa5", "#e39299"];
  const band = Math.ceil((g - 8) / sky.length);
  sky.forEach((s, i) => {
    R(ctx, 0, i * band, l.w, band + 1, s);
    if (i) for (let x = 0; x < l.w; x += 2) { R(ctx, x, i * band - 1, 1, 1, s); R(ctx, x + 1, i * band - 2, x % 4 ? 0 : 1, 1, s); }
  });
  for (let i = 0; i < l.w / 9; i++) R(ctx, rnd() * l.w, rnd() * g * 0.5, 1, 1, rnd() > 0.5 ? "#fff6d8" : "#b9a9e8");
  const mx = l.w * 0.27;
  oval(ctx, mx, 14, 7, 7, "#fff3cf"); oval(ctx, mx + 3, 12, 5, 5, sky[1]);

  // KL skyline
  const far = "#5b4288", near = "#43346f", landmark = "#352a60";
  for (let x = -4; x < l.w; ) { const w = 9 + rnd() * 12, h = 12 + rnd() * 20; R(ctx, x, g - 8 - h, w, h, far); x += w + rnd() * 4; }
  const twin = (x: number) => { R(ctx, x + 3, g - 58, 1, 8, landmark); R(ctx, x + 2, g - 51, 3, 6, landmark); R(ctx, x + 1, g - 45, 5, 10, landmark); R(ctx, x, g - 36, 7, 30, landmark); for (let y = g - 42; y < g - 10; y += 3) R(ctx, x + 2, y, 3, 1, "#ffd98a"); };
  const tx = Math.round(l.w * (l.tv ? 0.7 : 0.36));
  twin(tx); twin(tx + 12); R(ctx, tx + 7, g - 31, 5, 2, landmark);
  const kx = Math.round(l.w * 0.2);
  R(ctx, kx + 2, g - 54, 1, 14, landmark); R(ctx, kx, g - 42, 5, 5, landmark); R(ctx, kx - 1, g - 40, 7, 2, "#ff9eb5"); R(ctx, kx + 1, g - 37, 3, 30, landmark);
  for (let x = -6; x < l.w; ) {
    const w = 14 + rnd() * 16, h = 8 + rnd() * 15;
    R(ctx, x, g - 6 - h, w, h, near);
    for (let wy = g - 3 - h; wy < g - 9; wy += 4) for (let wx = x + 2; wx < x + w - 2; wx += 4) if (rnd() > 0.55) R(ctx, wx, wy, 2, 2, rnd() > 0.3 ? "#ffd98a" : "#ff9e7a");
    x += w + 1;
  }
  // trees and hedge
  for (let x = 4; x < l.w; x += 13 + rnd() * 12) { const r = 6 + Math.round(rnd() * 4); oval(ctx, x, g - 7, r + 1, r + 1, INK); oval(ctx, x, g - 7, r, r, "#3f7c78"); oval(ctx, x - 2, g - 9, r - 3, r - 4, "#5b9c88"); }
  R(ctx, 0, g - 6, l.w, 6, "#35686b"); R(ctx, 0, g - 6, l.w, 1, "#5b9c88");
  for (let x = 0; x < l.w; x += 3) R(ctx, x, g - 4 + (x % 2), 1, 1, "#4a857c");
  R(ctx, 0, g - 1, l.w, 1, INK);

  // paved ground
  R(ctx, 0, g, l.w, l.h - g, "#a396c4");
  for (let y = g, r = 0; y < l.h; y += 12, r++)
    for (let x = r % 2 ? -12 : 0; x < l.w; x += 24) {
      R(ctx, x, y, 23, 11, (x / 12 + r) % 4 === 0 ? "#aa9dca" : "#a094c1");
      R(ctx, x, y + 11, 24, 1, "#8d81b2"); R(ctx, x + 23, y, 1, 12, "#8d81b2");
      if (rnd() > 0.72) R(ctx, x + 3 + rnd() * 15, y + 3 + rnd() * 5, 2, 1, "#8d81b2");
    }
  // warm light spilling from the stall and over each table
  const pool = (x: number, y: number, rx: number, ry: number) => [1, 0.76, 0.5].forEach((k) => oval(ctx, x, y, Math.round(rx * k), Math.round(ry * k), "rgba(255,206,140,0.17)"));
  ctx.save(); ctx.beginPath(); ctx.rect(0, g, l.w, l.h - g); ctx.clip();
  pool(l.stall.x + STALL_W / 2, l.stall.y + STALL_H + 4, 96, 34);
  l.tables.forEach((t) => pool(t.x, t.y - 2, 44, 23));
  ctx.restore();

  // grass verge around the edge
  for (let x = 0; x < l.w; x += 2) { const h = 3 + Math.floor(rnd() * 4); R(ctx, x, l.h - h, 2, h, rnd() > 0.5 ? "#4f8f80" : "#5fa18c"); }
  // confetti someone already dropped
  for (let i = 0; i < l.w / 14; i++) R(ctx, rnd() * l.w, g + 34 + rnd() * (l.h - g - 44), 2, 1, ["#78aaff", "#ffdf80", "#ffb4a2", "#a8e0c7", "#ff7b6b"][i % 5]);

  if (l.bikes) { paintBike(ctx, l.bikes.x, l.bikes.y, "#ef5d60"); paintBike(ctx, l.bikes.x + 24, l.bikes.y + 3, "#5b8def"); }
  return c;
}

function paintBike(c: Ctx, x: number, y: number, col: string) {
  for (const wx of [x + 4, x + 20]) { oval(c, wx, y + 15, 4, 4, INK); oval(c, wx, y + 15, 2, 2, "#c8c2dc"); }
  R(c, x + 3, y + 7, 17, 6, INK); R(c, x + 4, y + 8, 15, 4, col); R(c, x + 4, y + 8, 15, 1, light(col));
  R(c, x + 2, y + 4, 10, 4, INK); R(c, x + 3, y + 5, 8, 2, "#5a4a70");
  R(c, x + 16, y + 1, 3, 9, INK); R(c, x + 14, y, 7, 2, INK); R(c, x + 20, y + 4, 3, 3, INK); R(c, x + 21, y + 5, 1, 1, "#fff3cf");
}

/* ── The stall: a back layer, staff in the middle, a front layer ── */
export function paintStallBack(): HTMLCanvasElement {
  const { c, ctx } = makeCanvas(STALL_W, STALL_H);
  B(ctx, 4, 20, 104, 62, "#7d5470");
  for (let y = 26; y < 60; y += 6) for (let x = 6 + ((y / 6) % 2) * 4; x < 106; x += 8) R(ctx, x, y, 7, 5, "#8a5f7a");
  R(ctx, 5, 24, 102, 5, "#ffe9b8"); // tube light glow
  R(ctx, 20, 25, 72, 2, "#fffdf0");
  // menu boards
  B(ctx, 9, 31, 18, 14, "#ffd98a"); for (let y = 34; y < 43; y += 3) { R(ctx, 11, y, 8, 1, "#a8436b"); R(ctx, 22, y, 3, 1, INK); }
  B(ctx, 86, 31, 17, 14, "#a8e0c7"); for (let y = 34; y < 43; y += 3) { R(ctx, 88, y, 8, 1, "#37776f"); R(ctx, 98, y, 3, 1, INK); }
  // shelf of mugs and condensed milk
  R(ctx, 45, 42, 22, 2, INK);
  ["#ef5d60", "#fff3dc", "#78aaff", "#ffd166", "#fff3dc"].forEach((k, i) => { R(ctx, 46 + i * 4, 36, 4, 6, INK); R(ctx, 47 + i * 4, 37, 2, 5, k); });
  return c;
}

export function paintStallFront(): HTMLCanvasElement {
  const { c, ctx } = makeCanvas(STALL_W, STALL_H);
  // posts
  B(ctx, 2, 18, 4, 66, "#c9a27c"); B(ctx, 106, 18, 4, 66, "#c9a27c");
  // counter
  B(ctx, 1, 61, 110, 24, "#d8e0ea"); R(ctx, 2, 62, 108, 3, "#ffffff"); R(ctx, 2, 65, 108, 1, "#9ea8c4");
  for (let x = 4; x < 108; x += 8) for (let y = 68; y < 82; y += 6) R(ctx, x, y, 7, 5, (x / 4 + y / 2) % 4 === 0 ? "#78aaff" : "#c0ccdf");
  // food cabinet
  B(ctx, 40, 44, 26, 18, "#bfe4ea"); R(ctx, 41, 52, 24, 1, INK);
  oval(ctx, 47, 50, 4, 1, "#e6a04c"); oval(ctx, 57, 50, 4, 1, "#c4553f"); oval(ctx, 47, 59, 4, 1, "#7fae5a"); oval(ctx, 57, 59, 4, 1, "#f2c14e");
  R(ctx, 43, 46, 1, 5, "#f4ffff"); R(ctx, 44, 45, 1, 4, "#f4ffff");
  // roti stack
  for (let i = 0; i < 4; i++) { oval(ctx, 34, 60 - i * 2, 5, 1, i % 2 ? "#e6b566" : "#f4cf86"); }
  // till
  B(ctx, 92, 51, 14, 11, "#6d6a94"); R(ctx, 94, 53, 10, 3, "#a8e0c7"); for (let x = 94; x < 104; x += 3) R(ctx, x, 58, 2, 2, "#fff3dc");
  // awning
  for (let i = 0; i < 14; i++) {
    const col = i % 2 ? "#fff3dc" : "#ef6a5f";
    R(ctx, i * 8, 9, 8, 11, col); R(ctx, i * 8, 17, 8, 3, dark(col, 0.15)); R(ctx, i * 8 + 1, 20, 6, 2, col); R(ctx, i * 8 + 2, 22, 4, 1, INK); R(ctx, i * 8, 20, 1, 2, INK); R(ctx, i * 8 + 7, 20, 1, 2, INK);
  }
  R(ctx, 0, 8, 112, 1, INK); R(ctx, 0, 8, 1, 13, INK); R(ctx, 111, 8, 1, 13, INK);
  // lightbox
  B(ctx, 16, 0, 80, 13, "#ffdf80"); R(ctx, 17, 1, 78, 2, "#fff6d0");
  pixelText(ctx, "RESTORAN CW MAJU", 22, 5, "#b23a55");
  return c;
}

export function paintSign(): HTMLCanvasElement {
  const { c, ctx } = makeCanvas(SIGN_W, SIGN_H);
  B(ctx, 7, 28, 5, 18, "#8f5f4a"); B(ctx, 32, 28, 5, 18, "#8f5f4a");
  B(ctx, 0, 4, 44, 32, "#c98d5e");
  R(ctx, 1, 5, 42, 2, "#e4b07c"); R(ctx, 1, 14, 42, 1, "#b67a50"); R(ctx, 1, 25, 42, 1, "#b67a50"); R(ctx, 1, 33, 42, 2, "#a96c48");
  for (const [x, y] of [[2, 6], [41, 6], [2, 33], [41, 33]]) R(ctx, x, y, 1, 1, INK);
  pixelText(ctx, "CW 21ST", 7, 9, "#4a2b3a");
  pixelText(ctx, "BIRTHDAY", 6, 17, "#fff3dc");
  pixelText(ctx, "6 MARCH", 7, 27, "#4a2b3a");
  // party hat on the corner
  for (let i = 0; i < 7; i++) R(ctx, 38 - Math.floor(i / 2), i, 1 + Math.floor(i / 2) * 2, 1, i % 2 ? "#ffd166" : "#78aaff");
  return c;
}

export function paintTvFrame(): HTMLCanvasElement {
  const { c, ctx } = makeCanvas(TV_W, TV_H);
  R(ctx, 10, 44, 3, 13, INK); R(ctx, 65, 44, 3, 13, INK); R(ctx, 6, 56, 11, 2, INK); R(ctx, 61, 56, 11, 2, INK);
  B(ctx, 0, 0, TV_W, 47, "#f4f1ff");
  R(ctx, 3, 3, TV_W - 6, 41, INK);
  return c;
}
/* Football is always on. */
export function drawMatch(c: Ctx, x: number, y: number, t: number) {
  for (let i = 0; i < 7; i++) R(c, x + 4 + i * 10, y + 4, 10, 39, i % 2 ? "#5fb06a" : "#6fbf78");
  R(c, x + 38, y + 4, 1, 39, "#dff5df"); oval(c, x + 39, y + 24, 6, 6, "#dff5df"); oval(c, x + 39, y + 24, 5, 5, "#67b771");
  R(c, x + 4, y + 16, 5, 1, "#dff5df"); R(c, x + 4, y + 31, 5, 1, "#dff5df"); R(c, x + 69, y + 16, 5, 1, "#dff5df"); R(c, x + 69, y + 31, 5, 1, "#dff5df");
  const bx = 39 + Math.sin(t * 0.7) * 26, by = 25 + Math.sin(t * 1.13) * 11;
  for (let i = 0; i < 10; i++) {
    const hx = 12 + (i % 5) * 13 + Math.sin(t * 0.8 + i * 2) * 5, hy = 13 + ((i * 7) % 26) + Math.cos(t * 0.9 + i) * 3;
    const px = hx + (bx - hx) * 0.22, py = hy + (by - hy) * 0.22;
    R(c, x + px, y + py, 2, 2, "#ffe0c4"); R(c, x + px, y + py + 2, 2, 2, i < 5 ? "#ffd166" : "#ef5d60");
  }
  R(c, x + bx, y + by, 2, 2, "#ffffff");
  R(c, x + 5, y + 5, 31, 7, INK); pixelText(c, "CW 2-1", x + 8, y + 6, "#ffffff");
}

export function paintTable(): HTMLCanvasElement {
  const { c, ctx } = makeCanvas(38, 28);
  R(ctx, 16, 14, 6, 11, INK); R(ctx, 17, 14, 4, 11, "#8a90b0"); oval(ctx, 19, 25, 7, 1, INK);
  oval(ctx, 19, 10, 18, 9, INK); oval(ctx, 19, 10, 17, 8, "#8e97b8"); oval(ctx, 19, 8, 17, 7, "#d8e0ea"); oval(ctx, 17, 6, 11, 4, "#eef3f8");
  // condiments
  R(ctx, 17, 2, 3, 6, INK); R(ctx, 18, 3, 1, 4, "#ef5d60"); R(ctx, 20, 3, 3, 5, INK); R(ctx, 21, 4, 1, 3, "#7c4a3a");
  return c;
}
export function paintStool(col: string): HTMLCanvasElement {
  const { c, ctx } = makeCanvas(12, 10);
  R(ctx, 1, 0, 10, 4, INK); R(ctx, 2, 1, 8, 2, light(col)); R(ctx, 1, 3, 3, 7, INK); R(ctx, 8, 3, 3, 7, INK); R(ctx, 2, 3, 1, 6, col); R(ctx, 9, 3, 1, 6, col); R(ctx, 4, 4, 4, 2, dark(col));
  return c;
}
export function paintPlant(): HTMLCanvasElement {
  const { c, ctx } = makeCanvas(16, 24);
  oval(ctx, 8, 8, 7, 7, INK); oval(ctx, 8, 8, 6, 6, "#4f8f80"); oval(ctx, 6, 6, 3, 3, "#7cbf9a"); R(ctx, 10, 9, 2, 2, "#ff9eb5"); R(ctx, 5, 11, 2, 2, "#ffd166");
  B(ctx, 3, 14, 10, 10, "#c96f55"); R(ctx, 4, 15, 8, 2, "#e08d70");
  return c;
}

/* Dishes, in the same order as DISHES in the engine. */
export function drawDish(c: Ctx, kind: number, x: number, y: number) {
  oval(c, x, y, 5, 2, INK); oval(c, x, y, 4, 1, "#ffffff");
  if (kind === 0) { R(c, x - 3, y - 1, 6, 2, "#eebd6a"); R(c, x - 2, y - 1, 2, 1, "#c98a3f"); }
  if (kind === 1) { R(c, x - 3, y - 1, 6, 2, "#e08a3c"); R(c, x - 1, y - 2, 3, 1, "#7fae5a"); }
  if (kind === 2) { R(c, x - 2, y - 2, 3, 3, "#fff8ea"); R(c, x + 1, y - 1, 2, 2, "#c4553f"); R(c, x - 4, y - 1, 2, 1, "#5fa15a"); }
  R(c, x + 5, y - 6, 4, 6, INK); R(c, x + 6, y - 5, 2, 4, kind === 1 ? "#ff9eb5" : "#d99a62"); R(c, x + 6, y - 5, 2, 1, "#fff3dc");
}

export function paintCat(step: number, sit: boolean): HTMLCanvasElement {
  const { c, ctx } = makeCanvas(18, 14);
  const o = "#f0a65a", w = "#fff3dc";
  if (sit) { R(ctx, 4, 5, 9, 9, INK); R(ctx, 5, 6, 7, 7, o); R(ctx, 1, 11, 5, 2, INK); }
  else {
    R(ctx, 2, 5, 11, 6, INK); R(ctx, 3, 6, 9, 4, o); R(ctx, 5, 6, 1, 2, "#c97a3a"); R(ctx, 8, 6, 1, 2, "#c97a3a");
    R(ctx, 0, 1, 2, 6, INK); R(ctx, 3 + step, 11, 2, 2, INK); R(ctx, 10 - step, 11, 2, 2, INK);
  }
  R(ctx, 9, 1, 8, 7, INK); R(ctx, 9, 0, 2, 2, INK); R(ctx, 15, 0, 2, 2, INK); R(ctx, 10, 2, 6, 5, o); R(ctx, 12, 5, 4, 2, w); R(ctx, 11, 3, 1, 2, INK); R(ctx, 15, 3, 1, 2, INK);
  return c;
}
