import { Px, INK, dark, light, mix } from "./pixels";

/* ── Guest character designs ───────────────────────────────────
   24 hand-designed guests. Each is hair + outfit + one quirk. Presentation is
   kept neutral on purpose: characters are dealt out automatically. */

export const SPRITE_W = 26;
export const SPRITE_H = 36;
/* Where the feet sit inside a sprite. */
export const FOOT_X = 13;
export const FOOT_Y = 34;

export type Dir = "down" | "up" | "left" | "right";
export type Pose = "stand" | "walk1" | "walk2" | "sit" | "eat" | "talk" | "blink";

type Hair = { f: string; s: string; u: string; long?: number };
type Outfit = "tee" | "stripe" | "hoodie" | "overalls" | "jersey" | "shirt" | "batik" | "cardigan";
type Quirk =
  | "none" | "glasses" | "partyhat" | "cap" | "beanie" | "headphones" | "bow" | "flower" | "sprout"
  | "cathood" | "froghood" | "bearhood" | "bunnyhood" | "bandage" | "buns" | "pony" | "crown" | "shades" | "spikes";

export type Design = {
  hair: keyof typeof HAIR;
  hairC: string;
  skin: string;
  outfit: Outfit;
  c1: string;
  c2: string;
  pants: string;
  quirk: Quirk;
  qc?: string;
};

/* Hair is stored as "how far down does each column reach" for the 18 columns
   across the head (base 36). f = front, s = facing right, u = from behind. */
const HAIR = {
  messy:  { f: "dda989a98a9a989add", s: "efgfedcbaa9a989a98", u: "defggfggfggfggfged" },
  neat:   { f: "cb98888899999999ac", s: "dfgfdcba9888888889", u: "deffffffffffffffed" },
  bob:    { f: "ghgaaaaa99aaaaaghg", s: "ghhhhggecaaaaaaaaa", u: "ghhhhhhhhhhhhhhhhg" },
  curtain:{ f: "ggfedb976679bdefgg", s: "fghhgfedca98789aba", u: "fghhhhhhhhhhhhhhgf" },
  long:   { f: "iihb9aa9889aa9bhii", s: "jkkkkjhfca99a99aa9", u: "jkkkkkkkkkkkkkkkkj", long: 23 },
  wavy:   { f: "jihca98789a98achij", s: "kllkkigeca98789a98", u: "klmlklmlkllklmlklk", long: 24 },
  buzz:   { f: "b9877777777777789b", s: "cedca9877777777778", u: "cdeeeeeeeeeeeeeedc" },
  sideswp:{ f: "edcbbbaaa99887789c", s: "dfgfedcbbbaaa99887", u: "deffggggggggggffed" },
  curly:  { f: "feea9a9a9a9a9a9eef", s: "ghhgfedbaa9a9a9a9a", u: "fghghghghghghghghf" },
} satisfies Record<string, Hair>;

const TOP = [8, 6, 5, 4, 3, 3, 2, 2, 2, 2, 2, 2, 3, 3, 4, 5, 6, 8];
const HEAD: [number, number, number][] = [
  [4, 8, 15], [5, 6, 17], [6, 5, 18], [7, 4, 19], [8, 4, 19], [9, 4, 19], [10, 4, 19], [11, 4, 19],
  [12, 4, 19], [13, 4, 19], [14, 4, 19], [15, 5, 18], [16, 6, 17], [17, 8, 15],
];

const S = { a: "#ffe3d0", b: "#f8cfae", c: "#e8b088", d: "#c98a63", e: "#9a6448" };
const H = { ink: "#3b3350", brown: "#7a4f4a", choc: "#55394a", sand: "#d9a867", plum: "#6d4a86", rust: "#b8604d", ash: "#8c8aa8", teal: "#4f8c94", pink: "#e58fa8" };

const d = (
  hair: keyof typeof HAIR, hairC: string, skin: string, outfit: Outfit,
  c1: string, c2: string, pants: string, quirk: Quirk, qc?: string,
): Design => ({ hair, hairC, skin, outfit, c1, c2, pants, quirk, qc });

export const ROSTER: Design[] = [
  d("messy",   H.ink,   S.a, "stripe",   "#78aaff", "#ffffff", "#4b4f7a", "partyhat", "#ffd166"),
  d("bob",     H.plum,  S.b, "cardigan", "#f6a5b8", "#fff3dc", "#5b567f", "bow", "#ff6f7d"),
  d("neat",    H.choc,  S.c, "shirt",    "#ffffff", "#5fae9b", "#3f4a6b", "glasses", "#2a2040"),
  d("curly",   H.brown, S.d, "overalls", "#ffcf6b", "#5577b8", "#5577b8", "none"),
  d("long",    H.ink,   S.a, "hoodie",   "#b79be8", "#8d70c4", "#4b4f7a", "headphones", "#ff8a70"),
  d("messy",   H.sand,  S.b, "jersey",   "#ef5d60", "#ffe08a", "#f4f1ff", "bandage", "#fff3dc"),
  d("bob",     H.choc,  S.b, "tee",      "#9bdcb4", "#ffffff", "#6b5a86", "froghood", "#7fc97f"),
  d("sideswp", H.ink,   S.c, "batik",    "#3f7fb5", "#ffd98a", "#4a3f5e", "none"),
  d("wavy",    H.rust,  S.a, "overalls", "#fff3dc", "#7e9f6a", "#7e9f6a", "flower", "#ff9eb5"),
  d("buzz",    H.ink,   S.e, "hoodie",   "#ffb35c", "#d98634", "#4a4668", "none"),
  d("curtain", H.brown, S.b, "shirt",    "#a8d4ff", "#2f5597", "#7a6a8c", "none"),
  d("neat",    H.ash,   S.a, "stripe",   "#4a4668", "#f4f1ff", "#2f2b45", "cathood", "#4a4668"),
  d("curly",   H.ink,   S.d, "tee",      "#ff8a70", "#fff3dc", "#4f6fae", "sprout", "#7fc97f"),
  d("long",    H.sand,  S.b, "cardigan", "#7fb7be", "#fff8ea", "#8a5a6c", "buns"),
  d("messy",   H.teal,  S.a, "jersey",   "#5b6fd6", "#ffffff", "#2f3560", "shades", "#2a2040"),
  d("bob",     H.pink,  S.a, "hoodie",   "#fff1f4", "#f2b5c4", "#8b7bb0", "bunnyhood", "#fdeef2"),
  d("sideswp", H.choc,  S.d, "overalls", "#ef8f8f", "#6a5a8f", "#6a5a8f", "cap", "#ffd166"),
  d("wavy",    H.ink,   S.c, "batik",    "#a8436b", "#ffc66b", "#3e3357", "none"),
  d("neat",    H.rust,  S.b, "tee",      "#c9a27c", "#fff3dc", "#5e6b52", "bearhood", "#a9764f"),
  d("curtain", H.ink,   S.a, "stripe",   "#e8636b", "#fff3dc", "#38406b", "beanie", "#4f9c8f"),
  d("messy",   H.plum,  S.c, "cardigan", "#e6c15a", "#4b4f7a", "#4b4f7a", "spikes"),
  d("curly",   H.sand,  S.a, "shirt",    "#ffd9e4", "#c0607f", "#6a7fb0", "crown", "#ffd166"),
  d("bob",     H.ink,   S.d, "stripe",   "#5fae9b", "#fff3dc", "#54406b", "pony"),
  d("buzz",    H.brown, S.c, "jersey",   "#3f9c74", "#ffffff", "#f0ead8", "headphones", "#78aaff"),
];

/* Staff, not dealt to guests. */
export const CASHIER = d("curly", "#2f2942", S.d, "shirt", "#4fa39a", "#fff3dc", "#3a3357", "none");
export const TEA_MAKER = d("neat", "#2f2942", S.e, "tee", "#fff3dc", "#ef5d60", "#3a3357", "none");

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/* Deal a character to each guest, in join order. Everyone is unique until the
   roster runs out; after that the same designs come back in new colours. New
   guests never change the characters already dealt. */
export function dealCharacters(ids: string[]): Map<string, Design> {
  const out = new Map<string, Design>();
  let used = new Set<number>();
  let round = 0;
  for (const id of ids) {
    if (used.size === ROSTER.length) {
      used = new Set();
      round++;
    }
    let i = hash(id) % ROSTER.length;
    while (used.has(i)) i = (i + 1) % ROSTER.length;
    used.add(i);
    out.set(id, round ? recolour(ROSTER[i], ROSTER[(i + round * 7) % ROSTER.length]) : ROSTER[i]);
  }
  return out;
}
const recolour = (a: Design, b: Design): Design => ({
  ...a, hairC: b.hairC, skin: b.skin, c1: b.c1, c2: b.c2, pants: b.pants,
});

/* ── Painting ──────────────────────────────────────────────── */

const OX = 1; // sprite grid offset so hats and outlines have room
const OY = 4;

export function paintCharacter(g: Design, dir: Dir, pose: Pose): HTMLCanvasElement {
  const p = new Px(SPRITE_W, SPRITE_H);
  const put = (x: number, y: number, c: string) => p.set(x + OX, y + OY, c);
  const box = (x: number, y: number, w: number, h: number, c: string) => p.rect(x + OX, y + OY, w, h, c);
  const side = dir === "left" || dir === "right";
  const back = dir === "up";
  const hair: Hair = HAIR[g.hair];
  const hairD = dark(g.hairC, 0.35);
  const hairL = light(g.hairC, 0.25);
  const skinD = dark(g.skin, 0.18);
  const walk = pose === "walk1" ? 1 : pose === "walk2" ? -1 : 0;
  const seated = pose === "sit" || pose === "eat";
  const hooded = g.quirk.endsWith("hood");
  const shoe = "#4a3d5c";

  // hair that hangs behind the shoulders
  if (hair.long && !hooded && !back) {
    if (side) box(3, 12, 8, hair.long - 11, hairD);
    else box(4, 12, 16, hair.long - 11, hairD);
  }
  if (g.quirk === "pony" && !back) {
    if (side) { box(0, 8, 4, 9, g.hairC); box(1, 17, 2, 2, hairD); }
    else { box(20, 8, 3, 8, g.hairC); box(21, 16, 1, 2, hairD); }
  }

  // legs
  if (seated) {
    if (side) { box(12, 25, 5, 2, g.pants); box(15, 27, 2, 2, g.pants); box(15, 28, 3, 1, shoe); }
    else { box(8, 26, 3, 2, g.pants); box(13, 26, 3, 2, g.pants); box(8, 28, 3, 1, shoe); box(13, 28, 3, 1, shoe); }
  } else if (side) {
    const s = walk * 2;
    box(10 - s, 26, 3, 3, dark(g.pants)); box(10 - s, 29, 4, 1, shoe);
    box(11 + s, 26, 3, 3, g.pants); box(11 + s, 29, 4, 1, shoe);
  } else {
    const l = walk === 1 ? 1 : 0, r = walk === -1 ? 1 : 0;
    box(8, 26, 3, 3 - l, g.pants); box(8, 29 - l, 3, 1, shoe);
    box(13, 26, 3, 3 - r, g.pants); box(13, 29 - r, 3, 1, shoe);
  }

  // torso
  const bx = side ? 8 : 7, bw = side ? 8 : 10;
  const top = g.c1;
  box(bx, 18, bw, 8, top);
  box(bx + bw - 1, 19, 1, 7, dark(top, 0.2));
  if (g.outfit === "stripe") for (let y = 20; y < 26; y += 2) box(bx, y, bw, 1, g.c2);
  if (g.outfit === "tee" && !back) box(side ? 13 : 10, 21, side ? 2 : 4, 2, g.c2);
  if (g.outfit === "hoodie") {
    box(bx, 18, bw, 2, g.c2);
    if (!back) { box(side ? 12 : 9, 23, side ? 3 : 6, 2, g.c2); if (!side) { put(10, 20, "#ffffff"); put(13, 20, "#ffffff"); } }
  }
  if (g.outfit === "overalls") {
    box(bx, 22, bw, 4, g.c2);
    if (side) box(11, 18, 2, 4, g.c2);
    else { box(8, 18, 2, 4, g.c2); box(14, 18, 2, 4, g.c2); if (!back) { box(9, 21, 6, 2, g.c2); put(8, 21, "#ffe08a"); put(15, 21, "#ffe08a"); } }
  }
  if (g.outfit === "jersey") {
    box(bx, 25, bw, 1, g.c2);
    if (!side) { put(11, 20, g.c2); put(10, 21, g.c2); put(11, 21, g.c2); box(11, 22, 1, 2, g.c2); box(10, 24, 3, 1, g.c2); }
  }
  if (g.outfit === "shirt" && !back) {
    if (side) box(15, 18, 1, 8, g.c2);
    else { box(9, 18, 2, 2, "#ffffff"); box(13, 18, 2, 2, "#ffffff"); box(11, 19, 2, 6, g.c2); }
  }
  if (g.outfit === "batik")
    for (let y = 19; y < 26; y++) for (let x = bx; x < bx + bw; x++) if ((x * 2 + y * 3) % 7 === 0) put(x, y, g.c2);
  if (g.outfit === "cardigan" && !back) box(side ? 13 : 10, 18, side ? 3 : 4, 8, g.c2);

  // arms
  const slv = dark(top, 0.1);
  if (side) {
    if (pose === "eat") { box(12, 20, 4, 2, slv); box(16, 17, 2, 3, g.skin); }
    else { const a = walk * -2; box(11 + a, 20, 3, 4, dark(top, 0.2)); box(11 + a, 24, 3, 1, g.skin); }
  } else {
    const raise = pose === "eat";
    box(5, 19 + Math.max(0, walk), 2, 5, slv); box(5, 24 + Math.max(0, walk), 2, 1, g.skin);
    if (raise) { box(17, 19, 2, 3, slv); box(15, 17, 3, 2, g.skin); }
    else { box(17, 19 + Math.max(0, -walk), 2, 5, slv); box(17, 24 + Math.max(0, -walk), 2, 1, g.skin); }
  }

  // head
  for (const [y, a, b] of HEAD) box(a, y, b - a + 1, 1, y >= 16 ? skinD : g.skin);
  if (!back) {
    const eye = (x: number) => {
      if (pose === "blink") { box(x, 13, 2, 1, INK); return; }
      box(x, 11, 2, 3, INK); put(x, 11, "#ffffff");
    };
    const blush = mix(g.skin, "#ff6f7d", 0.4);
    const open = pose === "talk" || pose === "eat";
    if (side) {
      eye(15); box(13, 14, 2, 1, blush);
      if (open) box(17, 15, 2, 2, "#a03a50"); else put(17, 15, dark(g.skin, 0.5));
    } else {
      eye(7); eye(15); box(5, 14, 2, 1, blush); box(17, 14, 2, 1, blush);
      if (open) box(11, 15, 2, 2, "#a03a50"); else box(11, 15, 2, 1, dark(g.skin, 0.5));
    }
  }

  // hair or hood
  const cols = back ? hair.u : side ? hair.s : hair.f;
  if (hooded) {
    const c = g.qc!, cd = dark(c, 0.22);
    for (let i = 0; i < 18; i++) {
      const x = i + 3;
      const face = back ? false : side ? x >= 12 : x >= 6 && x <= 17;
      const end = face ? 7 : 17 - (i < 2 || i > 15 ? 2 : 0);
      for (let y = TOP[i] - 1; y <= end; y++) put(x, y, y === end ? cd : c);
      if (face) for (let y = 8; y <= (x % 3 === 0 ? 10 : 9); y++) put(x, y, g.hairC);
    }
    if (!back) box(side ? 12 : 7, 17, side ? 7 : 10, 1, cd);
    const ears: [number, number][] = side ? [[8, 0]] : [[4, 0], [16, 0]];
    for (const [ex] of ears) {
      if (g.quirk === "cathood") { box(ex + 1, -1, 2, 1, c); box(ex, 0, 4, 4, c); box(ex + 1, 1, 2, 2, "#f6a5b8"); }
      if (g.quirk === "bearhood") { box(ex, 0, 4, 4, c); box(ex + 1, 1, 2, 2, light(c, 0.5)); }
      if (g.quirk === "bunnyhood") { box(ex, -3, 4, 7, c); box(ex + 1, -2, 2, 5, "#f6a5b8"); }
      if (g.quirk === "froghood") { box(ex, -1, 5, 5, c); if (!back) { box(ex + 1, 0, 3, 3, "#ffffff"); box(ex + 2, 1, 1, 2, INK); } }
    }
  } else {
    for (let i = 0; i < 18; i++) {
      const end = parseInt(cols[i] ?? "8", 36);
      for (let y = TOP[i]; y <= end; y++) put(i + 3, y, y >= end - (i % 2) ? hairD : g.hairC);
    }
    if (side) box(8, 5, 5, 1, hairL); else { box(6, 6, 3, 1, hairL); box(8, 5, 6, 1, hairL); }
  }

  // quirks
  const q = g.qc ?? g.hairC, qd = dark(q);
  switch (g.quirk) {
    case "glasses":
      if (side) { box(14, 10, 4, 1, q); box(14, 14, 4, 1, q); box(13, 11, 1, 3, q); box(18, 11, 1, 3, q); box(9, 11, 4, 1, q); }
      else if (!back) for (const x of [6, 14]) { box(x, 10, 4, 1, q); box(x, 14, 4, 1, q); box(x - 1, 11, 1, 3, q); box(x + 4, 11, 1, 3, q); }
      if (!side && !back) box(11, 11, 2, 1, q);
      break;
    case "shades":
      if (side) { box(13, 11, 6, 3, q); box(6, 11, 7, 1, q); put(16, 12, "#78aaff"); }
      else if (!back) { box(5, 11, 14, 1, q); box(6, 11, 5, 3, q); box(13, 11, 5, 3, q); put(7, 12, "#78aaff"); put(14, 12, "#78aaff"); }
      break;
    case "partyhat":
      for (let i = 0; i < 6; i++) box(11 - Math.floor(i / 1.5), i - 3, 2 + Math.floor(i / 1.5) * 2, 1, i % 2 ? "#ef5d60" : q);
      box(11, -4, 2, 1, "#ffffff");
      break;
    case "cap":
      for (let i = 0; i < 18; i++) for (let y = TOP[i] - 1; y <= 7; y++) put(i + 3, y, y === 7 ? qd : q);
      if (side) box(17, 7, 6, 2, qd); else if (!back) box(5, 8, 14, 1, qd);
      break;
    case "beanie":
      for (let i = 0; i < 18; i++) for (let y = TOP[i] - 1; y <= 8; y++) put(i + 3, y, y >= 6 ? (i % 2 ? qd : light(q, 0.2)) : q);
      box(10, -1, 4, 2, "#fff3dc");
      break;
    case "headphones":
      if (side) { box(10, 0, 3, 8, "#4a4668"); box(9, 9, 5, 6, q); box(10, 10, 3, 4, qd); }
      else { box(6, 1, 12, 1, "#4a4668"); box(4, 2, 3, 2, "#4a4668"); box(17, 2, 3, 2, "#4a4668"); box(2, 4, 2, 5, "#4a4668"); box(20, 4, 2, 5, "#4a4668"); box(1, 9, 3, 6, q); box(20, 9, 3, 6, q); }
      break;
    case "bow": { const x = side ? 6 : 14; box(x, 1, 3, 4, q); box(x + 4, 1, 3, 4, q); box(x + 3, 2, 1, 2, qd); break; }
    case "flower": { const x = side ? 8 : 16; box(x, 4, 4, 2, q); box(x + 1, 3, 2, 4, q); box(x + 1, 4, 2, 2, "#ffd166"); break; }
    case "sprout": box(11, -1, 1, 3, "#5a9c5a"); box(8, -3, 3, 2, q); box(12, -3, 3, 2, q); break;
    case "bandage": if (!back) { const x = side ? 14 : 16; box(x, 14, 3, 1, q); put(x + 1, 14, "#e8b088"); } break;
    case "buns": { const xs = side ? [6] : [3, 17]; for (const x of xs) { box(x, -1, 4, 5, g.hairC); box(x + 1, 0, 1, 1, hairL); box(x, 3, 4, 1, hairD); } break; }
    case "pony": if (back) { box(9, 8, 6, 14, g.hairC); box(9, 8, 6, 1, "#ff6f7d"); box(10, 21, 4, 2, hairD); } break;
    case "crown": box(8, 1, 8, 2, q); for (const x of [8, 11, 12, 15]) box(x, -1, 1, 2, q); put(10, 1, "#ef5d60"); put(13, 1, "#5fae9b"); break;
    case "spikes": for (const x of [4, 7, 11, 15, 18]) { box(x, 0, 2, 5, g.hairC); put(x, -1, g.hairC); } break;
  }

  p.outline();
  return p.toCanvas(dir === "left");
}

/* Sprites are painted once, then reused every frame. */
const cache = new WeakMap<Design, Map<string, HTMLCanvasElement>>();
export function sprite(g: Design, dir: Dir, pose: Pose) {
  let m = cache.get(g);
  if (!m) cache.set(g, (m = new Map()));
  const k = dir + pose;
  let c = m.get(k);
  if (!c) m.set(k, (c = paintCharacter(g, dir, pose)));
  return c;
}

/* ── The boss, up close (chat screen) ─────────────────────── */
export const PORTRAIT_W = 104;
export const PORTRAIT_H = 112;

export function paintPortrait(mouth: 0 | 1 | 2, blink: boolean): HTMLCanvasElement {
  const p = new Px(PORTRAIT_W, PORTRAIT_H);
  const skin = "#cf9068", skD = "#a96a55", skL = "#e5ac80";
  const hr = "#332b49", hrL = "#574a78";
  const shirt = "#4fa39a", shD = "#37776f";
  const cx = 52;

  // shoulders, shirt, neck
  p.oval(cx, 118, 47, 36, shirt, (_, y) => y < PORTRAIT_H);
  p.oval(cx + 6, 124, 47, 36, shD, (x, y) => x > 84 && y > 92);
  for (const x of [20, 32, 72]) p.rect(x, 96, 1, 16, shD);
  p.rect(43, 74, 18, 16, skD);
  p.oval(cx, 88, 9, 6, skin);
  for (let i = 0; i < 10; i++) { p.rect(39 + i, 82 + i, 5, 3, "#fff3dc"); p.rect(60 - i, 82 + i, 5, 3, "#fff3dc"); }
  p.rect(51, 94, 2, 18, shD);
  p.rect(51, 99, 2, 2, "#fff3dc"); p.rect(51, 106, 2, 2, "#fff3dc");
  // tea towel on the shoulder
  for (let i = 0; i < 26; i++) p.rect(74 + Math.floor(i / 7), 84 + i, 14, 1, i % 8 < 2 ? "#ef5d60" : "#fff8ea");
  // ears + head
  p.oval(26, 52, 5, 7, skin); p.oval(78, 52, 5, 7, skin);
  p.oval(26, 53, 2, 4, skD); p.oval(78, 53, 2, 4, skD);
  p.oval(cx, 48, 26, 31, skD);
  p.oval(cx - 1, 47, 25, 30, skin);
  p.oval(37, 58, 6, 3, "#dd8a72"); p.oval(66, 58, 6, 3, "#dd8a72");
  p.oval(cx - 2, 36, 12, 4, skL);
  // curly hair
  for (const [x, y, r] of [[28, 34, 9], [32, 22, 11], [44, 14, 12], [58, 13, 12], [70, 21, 11], [76, 34, 9], [51, 21, 13], [40, 27, 6], [54, 28, 6], [66, 27, 6]])
    p.oval(x, y, r, r, hr);
  for (const [x, y] of [[33, 17], [45, 8], [59, 7], [71, 16], [51, 18], [40, 22], [62, 20]]) { p.rect(x - 3, y, 5, 1, hrL); p.rect(x - 4, y + 1, 1, 3, hrL); }
  // pen behind the ear
  for (let i = 0; i < 12; i++) p.rect(76 + Math.floor(i / 2), 46 - i, 2, 1, i > 9 ? "#ef5d60" : "#ffd166");
  // brows
  p.rect(33, 40, 13, 3, hr); p.rect(59, 40, 13, 3, hr); p.rect(31, 41, 3, 2, hr); p.rect(71, 41, 3, 2, hr);
  // sleepy eyes
  for (const x of [35, 60]) {
    if (blink) { p.rect(x, 52, 10, 2, INK); continue; }
    p.rect(x, 46, 10, 9, "#fffaf0");
    p.rect(x - 1, 46, 12, 3, skD); p.rect(x - 1, 48, 12, 1, INK);
    p.rect(x + 3, 49, 5, 6, INK); p.rect(x + 4, 50, 2, 2, "#ffffff");
    p.rect(x + 1, 55, 8, 1, skD);
  }
  // nose, moustache, mouth
  p.rect(50, 54, 3, 6, skD); p.rect(48, 59, 7, 2, skD); p.rect(50, 58, 3, 1, skL);
  p.rect(42, 63, 20, 3, hr); p.rect(40, 65, 5, 2, hr); p.rect(59, 65, 5, 2, hr); p.rect(51, 63, 2, 1, skin);
  if (mouth === 0) { p.rect(46, 69, 12, 1, INK); p.rect(58, 68, 2, 1, INK); }
  if (mouth === 1) { p.rect(47, 68, 10, 4, "#7c2b45"); p.rect(48, 68, 8, 1, "#fffaf0"); }
  if (mouth === 2) { p.rect(46, 67, 12, 7, "#7c2b45"); p.rect(47, 67, 10, 2, "#fffaf0"); p.rect(49, 72, 6, 2, "#ef7f8b"); }
  p.outline();
  return p.toCanvas();
}
