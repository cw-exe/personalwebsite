"use client";

import Link from "next/link";
import { useState } from "react";
import s from "./party.module.css";

export function PartyGate({ onUnlocked }: { onUnlocked: () => Promise<void> }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/party-access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (res.ok) await onUnlocked();
      else setError(res.status === 401 ? "not quite, check the message cw sent you" : "couldn't check that, try again?");
    } catch {
      setError("couldn't check that, try again?");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={s.overlay}>
      <form className={s.board} onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="gate-title">
        <h2 id="gate-title" className={s.boardTitle}>guests only!</h2>
        <p className={s.gateText}>type the secret word from your invite to see who&apos;s here.</p>
        <label htmlFor="party-word" className={s.gateLabel}>the word</label>
        <input
          id="party-word" type="password" autoComplete="off" autoFocus required className={s.gateInput}
          value={password} onChange={(e) => setPassword(e.target.value)}
          aria-invalid={!!error} aria-describedby={error ? "gate-error" : undefined}
        />
        {error && <p id="gate-error" role="alert" className={s.gateError}>{error}</p>}
        <div className={s.boardBtns}>
          <Link href="/" className={s.boardBtn}>go back</Link>
          <button type="submit" className={s.boardBtn} disabled={busy}>{busy ? "checking..." : "let me in"}</button>
        </div>
      </form>
    </div>
  );
}
