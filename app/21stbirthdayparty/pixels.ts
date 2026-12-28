/* Tiny pixel-art toolkit. Every graphic in the party world is painted in code
   onto these buffers, so there are no image files to load. */

export const INK = "#2a2040";

export function mix(a: string, b: string, t: number): string {
  const n = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return (
    "#" +
    [0, 1, 2]
      .map((i) => Math.round(n(a, i) + (n(b, i) - n(a, i)) * t).toString(16).padStart(2, "0"))
      .join("")
  );
}
export const dark = (c: string, t = 0.28) => mix(c, "#3a2460", t);
export const light = (c: string, t = 0.35) => mix(c, "#fff6e8", t);

export function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  return { c, ctx };
}

export class Px {
  readonly d: (string | null)[];
  constructor(readonly w: number, readonly h: number) {
    this.d = new Array(w * h).fill(null);
  }
  get(x: number, y: number) {
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.d[y * this.w + x];
  }
  set(x: number, y: number, c: string | null) {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c;
  }
  rect(x: number, y: number, w: number, h: number, c: string) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, c);
  }
  /* Filled ellipse; `clip` limits which pixels are painted. */
  oval(cx: number, cy: number, rx: number, ry: number, c: string, clip?: (x: number, y: number) => boolean) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 && (!clip || clip(x, y))) this.set(x, y, c);
  }
  /* Paint a dark line around everything drawn so far. */
  outline(c = INK) {
    const src = this.d.slice();
    const at = (x: number, y: number) =>
      x >= 0 && y >= 0 && x < this.w && y < this.h && src[y * this.w + x] !== null;
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++)
        if (!at(x, y) && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) this.set(x, y, c);
  }
  toCanvas(flip = false) {
    const { c, ctx } = makeCanvas(this.w, this.h);
    this.d.forEach((col, i) => {
      if (!col) return;
      const x = i % this.w;
      ctx.fillStyle = col;
      ctx.fillRect(flip ? this.w - 1 - x : x, Math.floor(i / this.w), 1, 1);
    });
    return c;
  }
}

/* M and W need five columns to be readable. */
const WIDE: Record<string, number[]> = { M: [17, 27, 21, 17, 17], W: [17, 17, 21, 27, 17] };
/* 3×5 lettering for signs inside the scene. */
const FONT: Record<string, string> = {
  A: "25755", B: "65656", C: "34443", D: "65556", E: "74647", F: "74644", G: "34553", H: "55755",
  I: "72227", J: "11152", K: "55655", L: "44447", N: "65555", O: "25552", P: "65644",
  Q: "25563", R: "65655", S: "34216", T: "72222", U: "55557", V: "55552", X: "55255",
  Y: "55222", Z: "71247", "0": "75557", "1": "26227", "2": "61247", "3": "61216", "4": "55711",
  "5": "74616", "6": "34757", "7": "71122", "8": "75757", "9": "75716", "-": "00700", "!": "22202",
  "?": "61202", ":": "02020", " ": "00000",
};
export function pixelText(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, c: string) {
  ctx.fillStyle = c;
  for (const ch of s.toUpperCase()) {
    const w = WIDE[ch] ? 5 : 3;
    const rows = WIDE[ch] ?? [...(FONT[ch] ?? FONT["?"])].map(Number);
    rows.forEach((row, j) => {
      for (let b = 0; b < w; b++) if (row & (1 << (w - 1 - b))) ctx.fillRect(x + b, y + j, 1, 1);
    });
    x += w + 1;
  }
}
