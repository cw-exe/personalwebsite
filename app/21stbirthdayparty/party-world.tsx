"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { activityIdeas, schedule, signRows } from "../content/party";
import type { PartyGuest } from "../lib/party-guests";
import { GUEST_KEY } from "../lib/party-me";
import { createBlips, type Blips } from "./blips";
import { CashierChat } from "./cashier-chat";
import { PartyGate } from "./party-gate";
import { PartyWorld, type Hotspots } from "./engine";
import s from "./party.module.css";

const POLL_MS = 15_000;
const MUTE_KEY = "cw-party-muted";

function readMe(): PartyGuest | null {
  try {
    const g = JSON.parse(localStorage.getItem(GUEST_KEY) ?? "null");
    return typeof g?.id === "string" && typeof g?.name === "string" ? g : null;
  } catch {
    return null;
  }
}

export function PartyApp() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<PartyWorld | null>(null);
  const blipsRef = useRef<Blips | null>(null);
  const [blips, setBlips] = useState<Blips | null>(null);
  const [spots, setSpots] = useState<Hotspots | null>(null);
  const [guests, setGuests] = useState<PartyGuest[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [locked, setLocked] = useState(false);
  const refreshRef = useRef<() => Promise<void>>(async () => {});
  const [open, setOpen] = useState<"chat" | "sign" | null>(null);
  const [muted, setMuted] = useState(false);
  const [calm, setCalm] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const cashierBtn = useRef<HTMLButtonElement>(null);
  const signBtn = useRef<HTMLButtonElement>(null);
  const board = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = canvas.current!;
    let dead = false;
    let shut = false; // no password yet, so do not keep asking
    let w: PartyWorld | null = null;
    const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let startMuted = false;
    try { startMuted = localStorage.getItem(MUTE_KEY) === "true"; } catch { /* private mode */ }
    const b = createBlips(startMuted);
    blipsRef.current = b;

    const layout = () => { if (w) setSpots(w.resize(window.innerWidth, window.innerHeight)); };

    async function refresh(unlocked = false) {
      if (document.hidden || (shut && !unlocked)) return;
      try {
        const res = await fetch("/api/party-guests", { cache: "no-store" });
        if (res.status === 401) {
          shut = true;
          if (!dead) setLocked(true);
          return;
        }
        if (!res.ok) throw new Error(String(res.status));
        shut = false;
        const { guests: list } = (await res.json()) as { guests: PartyGuest[] };
        if (dead || !w) return;
        const me = readMe();
        const arrived = w.setGuests(list, me?.id ?? null);
        setGuests(list);
        setFailed(false);
        setLocked(false);
        if (arrived.length) {
          b.join();
          setBanner(arrived.length === 1 ? `${arrived[0]} joined the party!` : `${arrived.length} new guests joined the party!`);
        }
      } catch {
        if (!dead) setFailed(true);
      }
    }

    refreshRef.current = () => refresh(true);
    const onVisible = () => void refresh();

    const family = getComputedStyle(el).fontFamily;
    document.fonts.load(`400 16px ${family}`).catch(() => {}).then(() => {
      if (dead) return;
      setMuted(startMuted);
      setCalm(isCalm);
      setBlips(b);
      w = new PartyWorld(el, family, isCalm);
      world.current = w;
      layout();
      w.start();
      void refresh();
    });

    const poll = setInterval(() => void refresh(), POLL_MS);
    window.addEventListener("resize", layout);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      dead = true;
      clearInterval(poll);
      window.removeEventListener("resize", layout);
      document.removeEventListener("visibilitychange", onVisible);
      w?.stop();
      b.close();
    };
  }, []);

  useEffect(() => {
    if (!banner) return;
    const id = setTimeout(() => setBanner(null), 5000);
    return () => clearTimeout(id);
  }, [banner]);

  const show = (what: "chat" | "sign") => {
    blipsRef.current?.open();
    if (world.current) world.current.paused = true;
    setOpen(what);
  };
  const close = useCallback(() => {
    if (world.current) world.current.paused = false;
    setOpen((was) => {
      (was === "chat" ? cashierBtn : signBtn).current?.focus({ preventScroll: true });
      return null;
    });
  }, []);

  useEffect(() => { if (open === "sign") board.current?.focus({ preventScroll: true }); }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    blipsRef.current?.setMuted(next);
    if (!next) blipsRef.current?.select();
    try { localStorage.setItem(MUTE_KEY, String(next)); } catch { /* private mode */ }
  };

  const box = (r: Hotspots["sign"]) => ({ left: r.x, top: r.y, width: r.w, height: r.h });

  return (
    <main className={s.world}>
      <h1 className={s.srOnly}>Chin Wei&apos;s 21st birthday party</h1>
      <div inert={open !== null || locked}>
        <canvas
          ref={canvas}
          className={s.canvas}
          onClick={(e) => { if (world.current?.tap(e.clientX, e.clientY)) blipsRef.current?.select(); }}
          role="img"
          aria-label="A pixel-art mamak at dusk where everyone who has RSVP'd walks around, eats and chats"
        />
        {spots && (
          <>
            <button ref={signBtn} type="button" className={s.hotspot} style={box(spots.sign)} onClick={() => show("sign")} aria-label="Read the party signboard" />
            <button ref={cashierBtn} type="button" className={s.hotspot} style={box(spots.cashier)} onClick={() => show("chat")} aria-label="Talk to the mamak cashier" />
          </>
        )}
        <nav className={s.hud} aria-label="Party controls">
          <button type="button" className={s.hudBtn} onClick={toggleMute} aria-pressed={!muted}>sound {muted ? "off" : "on"}</button>
          <Link href="/" className={s.hudBtn}>exit</Link>
        </nav>
        <div className={s.status} role="status">
          {banner ? <p className={s.banner}>{banner}</p>
            : failed && !guests ? <p className={s.banner}>couldn&apos;t load the guests, trying again soon...</p>
            : guests?.length === 0 ? <p className={s.banner}>nobody here yet. be the first!</p>
            : null}
        </div>
      </div>

      {locked && <PartyGate onUnlocked={() => refreshRef.current()} />}

      {open === "sign" && (
        <div className={s.overlay} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
          <div ref={board} tabIndex={-1} className={s.board} role="dialog" aria-modal="true" aria-labelledby="sign-title">
            <h2 id="sign-title" className={s.boardTitle}>chin wei&apos;s 21st</h2>
            <dl className={s.rows}>
              {signRows.map((r) => (
                <div key={r.label} className={s.row}><dt>{r.label}</dt><dd>{r.value}</dd></div>
              ))}
              {guests && <div className={s.row}><dt>coming</dt><dd>{guests.length} so far</dd></div>}
            </dl>
            <h3 className={s.boardSub}>schedule</h3>
            <dl className={s.rows}>
              {schedule.map((r) => (
                <div key={r.time} className={s.row}><dt>{r.time}</dt><dd>{r.what}</dd></div>
              ))}
            </dl>
            <h3 className={s.boardSub}>activities we might do</h3>
            <ul className={s.ideas}>
              {activityIdeas.map((a) => (
                <li key={a.name}><strong>{a.name}</strong>{a.about}</li>
              ))}
            </ul>
            {!!guests?.length && (
              <p className={s.latest}>latest to join: {guests.slice(-3).reverse().map((g) => g.name).join(", ")}</p>
            )}
            <div className={s.boardBtns}>
              <Link href="/21stbirthday" className={s.boardBtn}>got an invite? rsvp</Link>
              <button type="button" className={s.boardBtn} onClick={() => { blipsRef.current?.select(); close(); }}>close</button>
            </div>
          </div>
        </div>
      )}

      {open === "chat" && blips && <CashierChat blips={blips} calm={calm} onClose={close} />}
    </main>
  );
}
