"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cashier } from "../content/party";
import type { Blips } from "./blips";
import { PORTRAIT_H, PORTRAIT_W, paintPortrait } from "./characters";
import s from "./party.module.css";

export function CashierChat({ blips, calm, onClose }: { blips: Blips; calm: boolean; onClose: () => void }) {
  const [line, setLine] = useState({ n: 0, text: cashier.greeting });
  const [shown, setShown] = useState(calm ? cashier.greeting.length : 0);
  const [asked, setAsked] = useState<string[]>([]);
  const portrait = useRef<HTMLCanvasElement>(null);
  const firstOption = useRef<HTMLButtonElement>(null);
  const typing = shown < line.text.length;
  const typingRef = useRef(typing);

  useEffect(() => { typingRef.current = typing; }, [typing]);
  useEffect(() => { firstOption.current?.focus({ preventScroll: true }); }, []);

  /* Typewriter, with a voice blip per letter and a beat on punctuation. */
  useEffect(() => {
    if (!typing) return;
    const prev = line.text[shown - 1];
    const wait = prev === "." || prev === "!" || prev === "?" ? 150 : 42;
    const id = setTimeout(() => {
      if (/[a-z0-9]/i.test(line.text[shown])) blips.voice(line.text[shown]);
      setShown((n) => n + 1);
    }, wait);
    return () => clearTimeout(id);
  }, [typing, shown, line, blips]);

  /* Portrait: mouth flaps while talking, blinks now and then. */
  useEffect(() => {
    const frames = [paintPortrait(0, false), paintPortrait(1, false), paintPortrait(2, false), paintPortrait(0, true)];
    let i = 0;
    const paint = () => {
      const ctx = portrait.current?.getContext("2d");
      if (!ctx) return;
      const f = typingRef.current && !calm ? [1, 2, 1, 0][i % 4] : !calm && i % 36 === 0 ? 3 : 0;
      ctx.clearRect(0, 0, PORTRAIT_W, PORTRAIT_H);
      ctx.drawImage(frames[f], 0, 0);
      i++;
    };
    paint();
    const id = setInterval(paint, 100);
    return () => clearInterval(id);
  }, [calm]);

  const speak = useCallback((text: string) => {
    setLine((l) => ({ n: l.n + 1, text }));
    setShown(calm ? text.length : 0);
  }, [calm]);

  return (
    <div className={s.chat} role="dialog" aria-modal="true" aria-label={`Chat with ${cashier.name}`}>
      <div className={s.chatGrid}>
        <div className={s.stage}>
          <canvas ref={portrait} width={PORTRAIT_W} height={PORTRAIT_H} className={s.portrait} aria-hidden />
        </div>

        <button type="button" className={s.dialogue} onClick={() => setShown(line.text.length)} tabIndex={typing ? 0 : -1} aria-label={typing ? "Skip to the end of the line" : undefined}>
          <span className={s.speaker}>{cashier.name}</span>
          <span aria-hidden>{line.text.slice(0, shown)}</span>
          {!typing && <span className={s.caret} aria-hidden>▼</span>}
        </button>
        <p className={s.srOnly} aria-live="polite" key={line.n}>{line.text}</p>

        <ul className={s.options} aria-label="Things to ask">
          {cashier.questions.map((q, i) => (
            <li key={q.id}>
              <button
                ref={i === 0 ? firstOption : undefined}
                type="button"
                className={`${s.option} ${asked.includes(q.id) ? s.asked : ""}`}
                onClick={() => {
                  blips.select();
                  setAsked((a) => (a.includes(q.id) ? a : [...a, q.id]));
                  speak(q.answer);
                }}
              >
                {q.ask}
              </button>
            </li>
          ))}
          <li>
            <button type="button" className={s.option} onClick={() => { blips.select(); onClose(); }}>{cashier.leave}</button>
          </li>
        </ul>
      </div>
    </div>
  );
}
