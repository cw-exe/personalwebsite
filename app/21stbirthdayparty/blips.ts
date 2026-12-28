/* Chiptune sounds, generated on the fly (no audio files). */
export type Blips = {
  voice: (char: string) => void;
  select: () => void;
  open: () => void;
  join: () => void;
  setMuted: (m: boolean) => void;
  close: () => void;
};

export function createBlips(startMuted: boolean): Blips {
  let ac: AudioContext | null = null;
  let muted = startMuted;

  function note(freq: number, dur: number, vol: number, delay = 0, type: OscillatorType = "square") {
    if (muted) return;
    ac ??= new AudioContext();
    if (ac.state === "suspended") void ac.resume();
    const at = ac.currentTime + delay;
    const osc = ac.createOscillator(), gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(vol, at + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(at);
    osc.stop(at + dur + 0.02);
  }

  return {
    /* The boss's voice: one low, slightly wobbly blip per letter. */
    voice: (ch) => note(150 + (ch.charCodeAt(0) % 6) * 9, 0.055, 0.07),
    select: () => note(620, 0.05, 0.04),
    open: () => { note(330, 0.07, 0.05); note(440, 0.07, 0.05, 0.07); note(660, 0.1, 0.05, 0.14); },
    join: () => [523, 659, 784, 1047].forEach((f, i) => note(f, 0.12, 0.05, i * 0.09, "triangle")),
    setMuted: (m) => { muted = m; },
    close: () => { void ac?.close(); ac = null; },
  };
}
