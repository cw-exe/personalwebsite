import type { PartyGuest } from "../lib/party-guests";
import { chats, eatLines, soloLines } from "../content/party";
import {
  CASHIER, FOOT_X, FOOT_Y, SPRITE_W, TEA_MAKER, dealCharacters, sprite, type Design, type Dir, type Pose,
} from "./characters";
import { INK, makeCanvas } from "./pixels";
import {
  SIGN_H, SIGN_W, STALL_H, STALL_W, drawDish, drawMatch, makeLayout, oval, paintBackground, paintCat, paintPlant,
  paintSign, paintStallBack, paintStallFront, paintStool, paintTable, paintTvFrame, type Layout, type Rect, type Table,
} from "./scenery";

const CELL = 6;
const SPEED = 19; // world pixels per second
const CASHIER_X = 80; // inside the stall

type Point = { x: number; y: number };
type Seat = Point & { table: Table; dir: Dir; plate: Point; by: Actor | null };
type Bubble = { text: string; at: number; until: number };
type State = "idle" | "walk" | "eat" | "chat" | "await";

type Actor = {
  id: string; name: string; look: Design; x: number; y: number; dir: Dir;
  state: State; timer: number; path: Point[]; then: (() => void) | null;
  seat: Seat | null; dish: number; bubble: Bubble | null; phase: number; born: number; hop: number;
};
type Chat = { a: Actor; b: Actor; lines: string[]; i: number; timer: number };

const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
const range = (a: number, b: number) => a + Math.random() * (b - a);
const short = (s: string, n: number) => ([...s].length > n ? [...s].slice(0, n - 1).join("").trimEnd() + "…" : s);

export type Hotspots = { cashier: Rect; sign: Rect };

export class PartyWorld {
  private ctx: CanvasRenderingContext2D;
  private scene = makeCanvas(1, 1);
  private bg = makeCanvas(1, 1).c;
  private l: Layout = makeLayout(320, 200);
  private scale = 3;
  private blocked: Uint8Array = new Uint8Array(0);
  private gw = 0;
  private gh = 0;
  private seats: Seat[] = [];
  private actors: Actor[] = [];
  private chatting: Chat[] = [];
  private cat = { x: 60, y: 150, tx: 60, ty: 150, wait: 2, flip: false };
  private art = {
    back: paintStallBack(), front: paintStallFront(), sign: paintSign(), tv: paintTvFrame(), table: paintTable(),
    red: paintStool("#ef5d60"), blue: paintStool("#5b8def"), plant: paintPlant(),
    cat: [paintCat(0, false), paintCat(2, false), paintCat(0, true)],
  };
  private raf = 0;
  private last = 0;
  private t = 0;
  private loaded = false;
  private meId: string | null = null;
  paused = false;

  constructor(private canvas: HTMLCanvasElement, private font: string, private calm: boolean) {
    this.ctx = canvas.getContext("2d")!;
  }

  /* ── setup ── */
  resize(vw: number, vh: number): Hotspots {
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    this.scale = Math.max(2, Math.floor(Math.min(vw / 420, vh / 240)));
    const w = Math.ceil(vw / this.scale), h = Math.ceil(vh / this.scale);
    this.canvas.width = Math.round(vw * dpr);
    this.canvas.height = Math.round(vh * dpr);
    this.canvas.style.width = `${vw}px`;
    this.canvas.style.height = `${vh}px`;
    this.scene = makeCanvas(w, h);
    this.l = makeLayout(w, h);
    this.bg = paintBackground(this.l);
    this.buildSeatsAndGrid();
    this.chatting = [];
    // everyone finds a new spot in the resized world
    for (const a of this.actors) {
      Object.assign(a, this.freeSpot(), { state: "idle", path: [], then: null, seat: null, bubble: null, timer: range(0, 3) });
    }
    Object.assign(this.cat, this.freeSpot(), { wait: 1 });
    this.cat.tx = this.cat.x; this.cat.ty = this.cat.y;
    const s = this.scale, { stall, sign } = this.l;
    return {
      cashier: { x: (stall.x + CASHIER_X - 17) * s, y: (stall.y + 22) * s, w: 34 * s, h: 62 * s },
      sign: { x: sign.x * s, y: sign.y * s, w: SIGN_W * s, h: SIGN_H * s },
    };
  }

  private buildSeatsAndGrid() {
    const l = this.l;
    this.gw = Math.ceil(l.w / CELL);
    this.gh = Math.ceil(l.h / CELL);
    this.blocked = new Uint8Array(this.gw * this.gh);
    const solid: Rect[] = [
      { x: 0, y: 0, w: l.w + CELL, h: l.ground + 8 },
      { x: 0, y: 0, w: 11, h: l.h + CELL }, { x: l.w - 11, y: 0, w: 11 + CELL, h: l.h + CELL },
      { x: 0, y: l.h - 17, w: l.w + CELL, h: 17 + CELL },
      { x: l.stall.x - 12, y: l.stall.y, w: STALL_W + 24, h: STALL_H + 3 },
      { x: l.sign.x - 4, y: l.sign.y, w: SIGN_W + 8, h: SIGN_H + 4 },
      ...l.tables.map((t) => ({ x: t.x - 33, y: t.y - 16, w: 66, h: 21 })),
    ];
    if (l.tv) solid.push({ x: l.tv.x - 6, y: l.tv.y, w: l.tv.w + 12, h: l.tv.h + 4 });
    if (l.bikes) solid.push({ x: l.bikes.x - 8, y: l.bikes.y, w: l.bikes.w + 16, h: l.bikes.h + 6 });
    for (let gy = 0; gy < this.gh; gy++)
      for (let gx = 0; gx < this.gw; gx++) {
        const x = (gx + 0.5) * CELL, y = (gy + 0.5) * CELL;
        if (solid.some((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h)) this.blocked[gy * this.gw + gx] = 1;
      }
    this.seats = l.tables.flatMap((t) => [
      { x: t.x - 25, y: t.y, table: t, dir: "right" as Dir, plate: { x: t.x - 11, y: t.y - 12 }, by: null },
      { x: t.x + 25, y: t.y, table: t, dir: "left" as Dir, plate: { x: t.x + 8, y: t.y - 12 }, by: null },
      { x: t.x, y: t.y - 13, table: t, dir: "down" as Dir, plate: { x: t.x - 2, y: t.y - 9 }, by: null },
    ]);
  }

  private free(gx: number, gy: number) {
    return gx >= 0 && gy >= 0 && gx < this.gw && gy < this.gh && !this.blocked[gy * this.gw + gx];
  }
  private freeSpot(): Point {
    let best: Point = { x: this.l.w / 2, y: this.l.h - 24 }, bestD = -1;
    for (let i = 0, found = 0; i < 300 && found < 8; i++) {
      const gx = Math.floor(Math.random() * this.gw), gy = Math.floor(Math.random() * this.gh);
      if (!this.free(gx, gy)) continue;
      found++;
      const p = { x: (gx + 0.5) * CELL, y: (gy + 0.5) * CELL };
      const near = Math.min(999, ...this.actors.map((a) => Math.hypot(a.x - p.x, (a.y - p.y) * 1.5)));
      if (near > bestD) { best = p; bestD = near; }
    }
    return best;
  }

  /* Shortest walk around the furniture. */
  private route(from: Point, to: Point): Point[] {
    const cell = (p: Point) => {
      const cx = Math.floor(p.x / CELL), cy = Math.floor(p.y / CELL);
      for (let r = 0; r < 14; r++)
        for (let dy = -r; dy <= r; dy++)
          for (let dx = -r; dx <= r; dx++)
            if (Math.max(Math.abs(dx), Math.abs(dy)) === r && this.free(cx + dx, cy + dy)) return (cy + dy) * this.gw + cx + dx;
      return -1;
    };
    const start = cell(from), goal = cell(to);
    if (start < 0 || goal < 0) return [];
    const prev = new Int32Array(this.gw * this.gh).fill(-1);
    prev[goal] = goal;
    const queue = [goal];
    for (let q = 0; q < queue.length && prev[start] < 0; q++) {
      const c = queue[q], x = c % this.gw, y = (c - x) / this.gw;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        if (!this.free(x + dx, y + dy) || (dx && dy && (!this.free(x + dx, y) || !this.free(x, y + dy)))) continue;
        const n = (y + dy) * this.gw + x + dx;
        if (prev[n] < 0) { prev[n] = c; queue.push(n); }
      }
    }
    if (prev[start] < 0) return [];
    const path: Point[] = [];
    for (let c = start; ; c = prev[c]) {
      path.push({ x: ((c % this.gw) + 0.5) * CELL, y: (Math.floor(c / this.gw) + 0.5) * CELL });
      if (c === goal) break;
    }
    return path;
  }

  /* ── guests ── */
  /* Returns the names of anyone who arrived since the last call. */
  setGuests(list: PartyGuest[], meId: string | null): string[] {
    this.meId = meId;
    const looks = dealCharacters(list.map((g) => g.id));
    const byId = new Map(this.actors.map((a) => [a.id, a]));
    const arrived: string[] = [];
    const next: Actor[] = [];
    for (const g of list) {
      const old = byId.get(g.id);
      if (old) {
        old.name = g.name;
        old.look = looks.get(g.id)!;
        next.push(old);
        byId.delete(g.id);
        continue;
      }
      const mine = g.id === meId;
      const a: Actor = {
        id: g.id, name: g.name, look: looks.get(g.id)!, ...this.freeSpot(), dir: pick(["down", "left", "right"] as const),
        state: "idle", timer: range(0.3, 4), path: [], then: null, seat: null, dish: 0, bubble: null,
        phase: Math.random() * 10, born: this.loaded || mine ? this.t : -9, hop: 0,
      };
      if (this.loaded) arrived.push(g.name);
      if (this.loaded || mine) { this.say(a, mine ? "i'm here!!" : "hello hello!", 4); a.timer = 4; a.dir = "down"; }
      this.actors.push(a); // so the next freeSpot() keeps its distance
      next.push(a);
    }
    for (const gone of byId.values()) this.release(gone);
    this.actors = next;
    this.loaded = true;
    return arrived;
  }
  private release(a: Actor) {
    if (a.seat) a.seat.by = null;
    a.seat = null;
    this.chatting = this.chatting.filter((c) => {
      if (c.a !== a && c.b !== a) return true;
      for (const o of [c.a, c.b]) { o.state = "idle"; o.timer = 1; o.path = []; o.then = null; }
      return false;
    });
  }
  private say(a: Actor, text: string, secs: number) {
    a.bubble = { text, at: this.t, until: this.t + secs };
  }
  private bubbles() {
    return this.actors.filter((a) => a.bubble).length;
  }
  private walkTo(a: Actor, p: Point, exact: boolean, then: () => void) {
    if (this.calm) { a.x = p.x; a.y = p.y; then(); return; }
    a.path = this.route(a, p);
    if (exact) a.path.push(p);
    if (!a.path.length) { a.state = "idle"; a.timer = 1; return; }
    a.state = "walk";
    a.then = then;
  }
  private rest(a: Actor, secs: number) {
    a.state = "idle";
    a.timer = secs;
  }

  /* Choose what a guest does next. */
  private decide(a: Actor) {
    if (a.seat) { a.seat.by = null; a.seat = null; }
    const roll = Math.random();
    if (roll < 0.36) {
      const seat = pick(this.seats.filter((s) => !s.by).concat([]));
      if (seat) {
        seat.by = a;
        a.seat = seat;
        this.walkTo(a, seat, true, () => {
          a.state = "eat"; a.dir = seat.dir; a.dish = Math.floor(Math.random() * 3); a.timer = range(12, 26);
        });
        if (a.state === "idle") { seat.by = null; a.seat = null; }
        return;
      }
    }
    if (roll < 0.6) {
      const mates = this.actors.filter((o) => o !== a && o.state === "idle" && !o.seat && o.born < this.t - 5);
      const b = mates.sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[Math.floor(Math.random() * Math.min(3, mates.length))];
      if (b) {
        const side = b.x > 40 && (a.x < b.x || b.x > this.l.w - 40) ? -1 : 1;
        const spot = { x: b.x + side * 28, y: b.y };
        if (this.free(Math.floor(spot.x / CELL), Math.floor(spot.y / CELL))) {
          b.state = "await"; b.timer = 25;
          const chat: Chat = { a, b, lines: pick(chats), i: -1, timer: 0 };
          this.chatting.push(chat);
          this.walkTo(a, spot, true, () => {
            a.state = b.state = "chat";
            a.dir = side < 0 ? "right" : "left"; b.dir = side < 0 ? "left" : "right";
            chat.i = 0; chat.timer = 0.4;
          });
          if (a.state === "idle") { this.chatting.pop(); this.rest(b, 2); }
          return;
        }
      }
    }
    if (roll < 0.7) {
      // queue up at the counter
      const p = { x: this.l.stall.x + range(18, 60), y: this.l.stall.y + STALL_H + range(6, 14) };
      this.walkTo(a, p, false, () => { a.dir = "up"; this.rest(a, range(3, 6)); if (this.bubbles() < 4) this.say(a, pick(["boss! order!", "teh ais satu", "roti kosong dua!"]), 3); });
      return;
    }
    if (roll < 0.78 && this.l.tv) {
      const tv = this.l.tv;
      this.walkTo(a, { x: tv.x + range(4, tv.w - 4), y: tv.y + tv.h + range(8, 24) }, false, () => {
        a.dir = "up"; this.rest(a, range(5, 10)); if (this.bubbles() < 4) this.say(a, pick(["GOALLL", "referee kayu!", "shoot la!"]), 3);
      });
      return;
    }
    this.walkTo(a, this.freeSpot(), false, () => this.rest(a, range(2, 6)));
  }

  private update(dt: number) {
    this.t += dt;
    const cap = this.l.w < 260 ? 3 : 6;
    for (const a of this.actors) {
      a.phase += dt;
      a.hop = Math.max(0, a.hop - dt * 2.4);
      if (a.bubble && this.t > a.bubble.until) a.bubble = null;
      if (a.state === "walk") {
        let step = SPEED * dt;
        while (step > 0 && a.path.length) {
          const p = a.path[0], dx = p.x - a.x, dy = p.y - a.y, dist = Math.hypot(dx, dy);
          if (dist > 0.5) a.dir = Math.abs(dx) > Math.abs(dy) * 0.9 ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
          if (dist <= step) { a.x = p.x; a.y = p.y; a.path.shift(); step -= dist; }
          else { a.x += (dx / dist) * step; a.y += (dy / dist) * step; step = 0; }
        }
        if (!a.path.length) { const then = a.then; a.then = null; a.state = "idle"; a.timer = 1; then?.(); }
        continue;
      }
      if (a.state === "chat") continue;
      a.timer -= dt;
      if (a.state === "await") { if (a.timer < 0) this.release(a); continue; }
      if (!a.bubble && this.bubbles() < cap && Math.random() < dt * (a.state === "eat" ? 0.05 : 0.07)) this.say(a, pick(a.state === "eat" ? eatLines : soloLines), 3.4);
      if (a.state === "idle" && Math.random() < dt * 0.3) a.dir = pick(["down", "left", "right", "down"] as const);
      if (a.timer <= 0) this.decide(a);
    }
    this.chatting = this.chatting.filter((c) => {
      if (c.i < 0) return true;
      c.timer -= dt;
      if (c.timer > 0) return true;
      if (c.i >= c.lines.length) { this.rest(c.a, range(1, 3)); this.rest(c.b, range(1, 4)); return false; }
      const [who, other] = c.i % 2 ? [c.b, c.a] : [c.a, c.b];
      other.bubble = null;
      const nm = (o: Actor) => short(o.name.split(" ")[0], 12);
      this.say(who, c.lines[c.i].replace("{a}", nm(c.a)).replace("{b}", nm(c.b)), 2.5);
      c.i++;
      c.timer = 2.7;
      return true;
    });
    // the resident cat
    const k = this.cat, dx = k.tx - k.x, dy = k.ty - k.y, dist = Math.hypot(dx, dy);
    if (dist > 1) { const s = Math.min(dist, 13 * dt); k.x += (dx / dist) * s; k.y += (dy / dist) * s; k.flip = dx < 0; }
    else if ((k.wait -= dt) < 0) {
      k.wait = range(4, 10);
      const p = this.freeSpot();
      if (!this.calm && this.clearLine(k, p)) { k.tx = p.x; k.ty = p.y; } else k.wait = 0.5;
    }
  }
  private clearLine(a: Point, b: Point) {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 3);
    for (let i = 0; i <= n; i++) if (!this.free(Math.floor((a.x + ((b.x - a.x) * i) / n) / CELL), Math.floor((a.y + ((b.y - a.y) * i) / n) / CELL))) return false;
    return true;
  }

  /* Poke a guest: they hop and tell you their name. */
  tap(px: number, py: number): boolean {
    const x = px / this.scale, y = py / this.scale;
    const hit = this.actors.filter((a) => Math.abs(a.x - x) < 12 && y > a.y - 32 && y < a.y + 8).sort((p, q) => q.y - p.y)[0];
    if (!hit) return false;
    hit.hop = 1;
    this.say(hit, hit.id === this.meId ? "that's me!" : `hi, i'm ${hit.name}!`, 2.8);
    return true;
  }

  /* ── drawing ── */
  private pose(a: Actor): Pose {
    if (a.state === "walk") return (["walk1", "stand", "walk2", "stand"] as const)[Math.floor(a.phase * 6) % 4];
    const talking = a.bubble && this.t - a.bubble.at < 1.6 && Math.floor(a.phase * 7) % 2 === 0;
    if (a.state === "eat") return Math.floor(a.phase * 1.4) % 4 === 0 ? "eat" : "sit";
    if (talking) return "talk";
    return a.phase % 3.7 < 0.13 ? "blink" : "stand";
  }
  private drawActor(c: CanvasRenderingContext2D, a: Actor) {
    const lift = Math.round(Math.sin(a.hop * Math.PI) * 7) + (a.state === "eat" ? 3 : 0);
    const x = Math.round(a.x), y = Math.round(a.y);
    if (a.state !== "eat") oval(c, x, y - 1, 8, 2, "rgba(42,32,64,0.28)");
    c.drawImage(sprite(a.look, a.dir, this.pose(a)), x - (a.dir === "left" ? SPRITE_W - FOOT_X : FOOT_X), y - FOOT_Y - lift);
    const age = this.t - a.born;
    if (age < 0.8 && !this.calm) for (let i = 0; i < 8; i++) {
      const an = (i / 8) * Math.PI * 2, r = 6 + age * 22;
      c.fillStyle = i % 2 ? "#ffffff" : "#ffd166";
      c.fillRect(Math.round(x + Math.cos(an) * r), Math.round(y - 14 + Math.sin(an) * r), 3, 3);
    }
  }

  private draw() {
    const { c, ctx } = this.scene, l = this.l, t = this.calm ? 0 : this.t;
    ctx.drawImage(this.bg, 0, 0);

    // string lights, hung behind the stall
    const span = 74, n = Math.ceil(l.w / span);
    for (let i = 0; i < n; i++) for (let s = 0; s <= span; s += 1) {
      const u = s / span, x = i * span + s, y = Math.round(3 + Math.sin(u * Math.PI) * 9);
      ctx.fillStyle = INK; ctx.fillRect(x, y, 1, 1);
      if (s % 12 === 6) {
        const on = Math.sin(t * 2 + x * 1.7) > -0.5;
        ctx.fillStyle = on ? ["#ffdf80", "#ff9eb5", "#9fd0ff", "#a8e0c7"][(x / 12 | 0) % 4] : "#8a78a8";
        ctx.fillRect(x - 1, y + 1, 3, 3);
        if (on) { ctx.fillStyle = "rgba(255,240,190,0.2)"; ctx.fillRect(x - 2, y - 1, 5, 7); ctx.fillRect(x - 3, y, 7, 5); }
      }
    }

    const items: { y: number; draw: () => void }[] = [];
    items.push({ y: l.sign.y + SIGN_H, draw: () => ctx.drawImage(this.art.sign, l.sign.x, l.sign.y) });
    items.push({ y: l.stall.y + STALL_H, draw: () => this.drawStall(ctx, t) });
    if (l.tv) { const tv = l.tv; items.push({ y: tv.y + tv.h, draw: () => { ctx.drawImage(this.art.tv, tv.x, tv.y); drawMatch(ctx, tv.x, tv.y, t); } }); }
    for (const p of l.plants) items.push({ y: p.y, draw: () => ctx.drawImage(this.art.plant, p.x - 8, p.y - 24) });
    l.tables.forEach((tb, i) => {
      const stool = i % 2 ? this.art.blue : this.art.red;
      for (const s of this.seats) if (s.table === tb) items.push({ y: s.y - 1, draw: () => ctx.drawImage(stool, s.x - 6, s.y - 10) });
      items.push({ y: tb.y - 0.5, draw: () => {
        ctx.drawImage(this.art.table, tb.x - 19, tb.y - 26);
        for (const s of this.seats) if (s.table === tb && s.by?.state === "eat") {
          drawDish(ctx, s.by.dish, s.plate.x, s.plate.y - 5);
          for (let k = 0; k < 2; k++) { const r = (t * 0.8 + k * 0.5) % 1; ctx.fillStyle = `rgba(255,255,255,${0.7 - r * 0.7})`; ctx.fillRect(Math.round(s.plate.x + Math.sin(t * 3 + k * 2)), Math.round(s.plate.y - 9 - r * 7), 1, 2); }
        }
      } });
    });
    for (const a of this.actors) items.push({ y: a.y, draw: () => this.drawActor(ctx, a) });
    const k = this.cat;
    items.push({ y: k.y, draw: () => {
      const moving = Math.hypot(k.tx - k.x, k.ty - k.y) > 1;
      const im = this.art.cat[moving ? Math.floor(t * 6) % 2 : 2];
      ctx.save(); ctx.translate(Math.round(k.x), Math.round(k.y) - 13); if (k.flip) ctx.scale(-1, 1); ctx.drawImage(im, -9, 0); ctx.restore();
    } });
    items.sort((a, b) => a.y - b.y).forEach((i) => i.draw());

    const o = this.ctx, px = this.canvas.width / (this.canvas.clientWidth || this.canvas.width);
    o.setTransform(px, 0, 0, px, 0, 0);
    o.imageSmoothingEnabled = false;
    o.drawImage(c, 0, 0, c.width * this.scale, c.height * this.scale);
    this.drawText(o, t);
  }

  private drawStall(c: CanvasRenderingContext2D, t: number) {
    const { x, y } = this.l.stall;
    c.drawImage(this.art.back, x, y);
    // teh tarik, forever
    c.drawImage(sprite(TEA_MAKER, "down", Math.sin(t * 2) > 0 ? "eat" : "stand"), x + 7, y + 32);
    const pull = Math.round((Math.sin(t * 2) * 0.5 + 0.5) * 13);
    c.fillStyle = INK; c.fillRect(x + 28, y + 45 - pull, 6, 6); c.fillRect(x + 28, y + 53, 6, 6);
    c.fillStyle = "#d8e0ea"; c.fillRect(x + 29, y + 46 - pull, 4, 4); c.fillRect(x + 29, y + 54, 4, 4);
    c.fillStyle = "#d99a62"; c.fillRect(x + 30, y + 50 - pull, 2, pull + 4);
    const hop = Math.abs(Math.sin(t * 2.2)) > 0.93 ? 1 : 0;
    c.drawImage(sprite(CASHIER, "down", t % 3.1 < 0.12 ? "blink" : "stand"), x + CASHIER_X - 13, y + 31 - hop);
    c.drawImage(this.art.front, x, y);
    // "talk to me" arrow
    const ay = y + 22 + Math.round(Math.sin(t * 5) * 2), ax = x + CASHIER_X;
    c.fillStyle = INK; for (let i = 0; i < 6; i++) c.fillRect(ax - 6 + i, ay - 1 + i, 12 - i * 2, 2); c.fillRect(ax - 3, ay - 5, 6, 5);
    c.fillStyle = "#ffdf3d"; for (let i = 0; i < 4; i++) c.fillRect(ax - 4 + i, ay + i, 8 - i * 2, 1); c.fillRect(ax - 2, ay - 4, 4, 4);
  }

  private tag(o: CanvasRenderingContext2D, text: string, x: number, y: number, fill: string) {
    o.lineWidth = 4; o.lineJoin = "round"; o.strokeStyle = INK; o.strokeText(text, x, y);
    o.fillStyle = fill; o.fillText(text, x, y);
  }
  private drawText(o: CanvasRenderingContext2D, t: number) {
    const s = this.scale, vw = this.canvas.clientWidth, vh = this.canvas.clientHeight;
    o.textAlign = "center"; o.textBaseline = "top";
    o.font = `400 ${s >= 3 ? 17 : 15}px ${this.font}`;
    for (const a of [...this.actors].sort((p, q) => p.y - q.y)) {
      const me = a.id === this.meId, label = short(a.name, 14);
      const half = o.measureText(label).width / 2 + 4;
      const x = Math.max(half, Math.min(vw - half, a.x * s));
      this.tag(o, label, x, Math.min(vh - 17, (a.y + 1) * s), me ? "#ffdf3d" : "#ffffff");
      if (me && !a.bubble) this.tag(o, "▼ you", x, (a.y - 41) * s - 6 + Math.sin(t * 4) * 3, "#ffdf3d");
    }
    // call-to-action plates
    const { stall, sign } = this.l;
    this.plate(o, "talk to the boss!", (stall.x + CASHIER_X) * s, (stall.y + 68) * s, vw);
    this.plate(o, "read me", (sign.x + SIGN_W / 2) * s, (sign.y + SIGN_H - 5) * s, vw);

    // speech bubbles go on top of everything
    o.font = `400 ${s >= 3 ? 20 : 17}px ${this.font}`;
    const lh = s >= 3 ? 20 : 17, max = s >= 3 ? 190 : 140;
    for (const a of this.actors) {
      if (!a.bubble) continue;
      const lines: string[] = [];
      for (const w of a.bubble.text.split(" ")) {
        const cur = lines.length ? `${lines[lines.length - 1]} ${w}` : w;
        if (lines.length && o.measureText(cur).width <= max) lines[lines.length - 1] = cur; else lines.push(w);
      }
      const w = Math.ceil(Math.max(...lines.map((i) => o.measureText(i).width))) + 18, h = lines.length * lh + 11;
      const tipX = a.x * s, tipY = Math.max(h + 12, (a.y - 35) * s);
      const x = Math.round(Math.max(4, Math.min(vw - w - 4, tipX - w / 2))), y = Math.round(tipY - h - 8);
      o.fillStyle = INK; o.fillRect(x + 3, y, w - 6, h); o.fillRect(x, y + 3, w, h - 6); o.fillRect(tipX - 6, y + h - 3, 12, 6); o.fillRect(tipX - 3, y + h, 6, 6);
      o.fillStyle = "#fffaf0"; o.fillRect(x + 5, y + 3, w - 10, h - 6); o.fillRect(x + 3, y + 5, w - 6, h - 10); o.fillRect(tipX - 3, y + h - 4, 6, 5);
      o.fillStyle = INK;
      let left = this.calm ? 999 : Math.floor((this.t - a.bubble.at) * 32);
      o.textAlign = "left";
      lines.forEach((line, i) => { o.fillText(line.slice(0, Math.max(0, left)), x + 9, y + 6 + i * lh); left -= line.length; });
    }
  }
  private plate(o: CanvasRenderingContext2D, text: string, cx: number, y: number, vw: number) {
    const w = o.measureText(text).width + 14, x = Math.round(Math.max(3, Math.min(vw - w - 3, cx - w / 2)));
    o.fillStyle = INK; o.fillRect(x, y, w, 21);
    o.fillStyle = "#ffdf3d"; o.fillRect(x + 2, y + 2, w - 4, 17);
    o.fillStyle = INK; o.textAlign = "center"; o.fillText(text, x + w / 2, y + 4);
  }

  /* ── loop ── */
  start() {
    const frame = (now: number) => {
      this.raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - this.last) / 1000);
      if (this.paused || dt < 1 / 40) return; // ~30fps is plenty for pixel art
      this.last = now;
      this.update(dt);
      this.draw();
    };
    this.raf = requestAnimationFrame(frame);
  }
  stop() {
    cancelAnimationFrame(this.raf);
  }
}
