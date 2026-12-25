"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";

type Feedback = {
  id: string;
  sender_name: string | null;
  message: string;
  created_at: string;
  read_at: string | null;
};

type Filter = "all" | "unread" | "named" | "anonymous";

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxW: number,
): string[] {
  const out: string[] = [];
  for (const para of text.split(/\n/)) {
    if (!para.trim()) {
      out.push("");
      continue;
    }
    const words = para.split(/\s+/);
    let line = "";
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width <= maxW) {
        line = test;
        continue;
      }
      if (line) out.push(line);
      if (ctx.measureText(w).width > maxW) {
        let cur = "";
        for (const ch of w) {
          const t2 = cur + ch;
          if (ctx.measureText(t2).width <= maxW) cur = t2;
          else {
            out.push(cur);
            cur = ch;
          }
        }
        line = cur;
      } else {
        line = w;
      }
    }
    if (line) out.push(line);
  }
  return out;
}

function fitMessage(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxW: number,
  maxH: number,
  family: string,
) {
  const sizes = [84, 76, 68, 60, 54, 48, 42, 38, 34, 30];
  for (const size of sizes) {
    ctx.font = `500 ${size}px ${family}, system-ui, sans-serif`;
    const lineHeight = Math.round(size * 1.32);
    const lines = wrapLines(ctx, text, maxW);
    const total = lines.length * lineHeight;
    if (total <= maxH) return { lines, lineHeight, size };
  }
  const size = 28;
  ctx.font = `500 ${size}px ${family}, system-ui, sans-serif`;
  const lineHeight = Math.round(size * 1.32);
  const lines = wrapLines(ctx, text, maxW);
  const maxLines = Math.max(1, Math.floor(maxH / lineHeight));
  if (lines.length > maxLines) {
    const clipped = lines.slice(0, maxLines);
    clipped[clipped.length - 1] =
      clipped[clipped.length - 1].replace(/\s*\S*$/, "") + "…";
    return { lines: clipped, lineHeight, size };
  }
  return { lines, lineHeight, size };
}

async function exportFeedbackPng(f: Feedback) {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const root = getComputedStyle(document.documentElement);
  const wordmark =
    root.getPropertyValue("--font-fredoka").trim() || "system-ui";
  const display =
    root.getPropertyValue("--font-bricolage").trim() || "system-ui";

  try {
    await document.fonts.ready;
  } catch {}

  const skyHi = "#B9DAFF";
  const skyLo = "#E8F2FF";
  const ink = "#1A2540";
  const inkMuted = "#5B6B85";
  const accent = "#78AAFF";
  const accentButter = "#FFDF80";
  const accentMint = "#A8E0C7";
  const accentPeach = "#FFB4A2";
  const shadow = "rgba(26,37,64,0.85)";

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, skyHi);
  bg.addColorStop(1, skyLo);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const blob = (x: number, y: number, r: number, color: string, a: number) => {
    ctx.save();
    ctx.globalAlpha = a;
    ctx.filter = "blur(80px)";
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  blob(-120, 240, 340, accent, 0.45);
  blob(W + 80, 420, 320, accentPeach, 0.35);
  blob(W + 40, H - 320, 420, accentButter, 0.55);
  blob(-80, H - 500, 380, accentMint, 0.4);

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = inkMuted;
  ctx.font = `500 30px ${display}, system-ui, sans-serif`;
  const label = "A N O N Y M O U S   ·   H O N E S T   ·   O N E - W A Y";
  ctx.fillText(label, W / 2, 180);

  ctx.font = `700 118px ${wordmark}, system-ui, sans-serif`;
  const part1 = "tell me ";
  const part2 = "something";
  const w1 = ctx.measureText(part1).width;
  const w2 = ctx.measureText(part2).width;
  const total = w1 + w2;
  const startX = (W - total) / 2;
  ctx.textAlign = "left";
  ctx.fillStyle = ink;
  ctx.fillText(part1, startX, 326);
  ctx.fillStyle = accent;
  ctx.fillText(part2, startX + w1, 326);

  const cardX = 80;
  const cardY = 440;
  const cardW = W - 160;
  const cardH = 1180;
  const cardR = 48;

  ctx.fillStyle = shadow;
  roundRectPath(ctx, cardX, cardY + 18, cardW, cardH, cardR);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  roundRectPath(ctx, cardX, cardY, cardW, cardH, cardR);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = ink;
  roundRectPath(ctx, cardX, cardY, cardW, cardH, cardR);
  ctx.stroke();

  const padX = 70;
  const headerY = cardY + 90;
  const avR = 44;
  const avCx = cardX + padX + avR;
  const avCy = headerY + avR;

  ctx.fillStyle = f.sender_name ? accentMint : "#EEF4FF";
  ctx.beginPath();
  ctx.arc(avCx, avCy, avR, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = ink;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = ink;
  if (f.sender_name) {
    ctx.font = `600 42px ${wordmark}, system-ui, sans-serif`;
    ctx.fillText(f.sender_name.slice(0, 1).toUpperCase(), avCx, avCy + 2);
  } else {
    ctx.font = `48px "Apple Color Emoji","Segoe UI Emoji",system-ui,sans-serif`;
    ctx.fillText("👻", avCx, avCy + 2);
  }
  ctx.textBaseline = "alphabetic";

  ctx.textAlign = "left";
  ctx.font = `500 44px ${wordmark}, system-ui, sans-serif`;
  ctx.fillStyle = f.sender_name ? ink : inkMuted;
  ctx.fillText(f.sender_name ?? "anonymous", avCx + avR + 24, avCy + 16);

  const bodyX = cardX + padX;
  const bodyTop = headerY + avR * 2 + 60;
  const bodyMaxW = cardW - padX * 2;
  const bodyMaxH = cardH - (bodyTop - cardY) - 110;
  const fitted = fitMessage(ctx, f.message, bodyMaxW, bodyMaxH, display);

  const blockH = fitted.lines.length * fitted.lineHeight;
  const bodyY = bodyTop + Math.max(0, (bodyMaxH - blockH) / 2);
  ctx.textAlign = "left";
  ctx.fillStyle = ink;
  fitted.lines.forEach((line, i) => {
    ctx.fillText(line, bodyX, bodyY + (i + 1) * fitted.lineHeight - 8);
  });

  const dateStr = new Date(f.created_at).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  ctx.textAlign = "right";
  ctx.font = `500 26px ${display}, system-ui, sans-serif`;
  ctx.fillStyle = inkMuted;
  ctx.fillText(dateStr, cardX + cardW - padX, cardY + cardH - 46);

  ctx.textAlign = "center";
  ctx.font = `500 28px ${display}, system-ui, sans-serif`;
  ctx.fillStyle = inkMuted;
  ctx.fillText("reply via", W / 2, H - 200);

  ctx.font = `700 54px ${wordmark}, system-ui, sans-serif`;
  ctx.fillStyle = ink;
  ctx.fillText("chinweiling.site/tellmesmtg", W / 2, H - 134);

  const chipText = "send yours →";
  ctx.font = `600 28px ${display}, system-ui, sans-serif`;
  const chipW = ctx.measureText(chipText).width + 56;
  const chipH = 60;
  const chipX = (W - chipW) / 2;
  const chipY = H - 100;
  ctx.fillStyle = shadow;
  roundRectPath(ctx, chipX, chipY + 6, chipW, chipH, chipH / 2);
  ctx.fill();
  ctx.fillStyle = accent;
  roundRectPath(ctx, chipX, chipY, chipW, chipH, chipH / 2);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = ink;
  roundRectPath(ctx, chipX, chipY, chipW, chipH, chipH / 2);
  ctx.stroke();
  ctx.fillStyle = "#FFFFFF";
  ctx.textBaseline = "middle";
  ctx.fillText(chipText, W / 2, chipY + chipH / 2 + 1);
  ctx.textBaseline = "alphabetic";

  await new Promise<void>((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        resolve();
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const date = new Date(f.created_at).toISOString().slice(0, 10);
      a.download = `tellmesmtg-${date}-${f.id.slice(0, 6)}.png`;
      a.href = url;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      resolve();
    }, "image/png");
  });
}

export function FeedbackViewer({ feedbacks }: { feedbacks: Feedback[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [exporting, setExporting] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return feedbacks.filter((f) => {
      if (filter === "unread" && f.read_at) return false;
      if (filter === "named" && !f.sender_name) return false;
      if (filter === "anonymous" && f.sender_name) return false;
      if (q) {
        const hay = `${f.sender_name ?? ""} ${f.message}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [feedbacks, filter, query]);

  const stats = useMemo(() => {
    const unread = feedbacks.filter((f) => !f.read_at).length;
    const named = feedbacks.filter((f) => f.sender_name).length;
    return { total: feedbacks.length, unread, named, anon: feedbacks.length - named };
  }, [feedbacks]);

  async function toggleRead(f: Feedback) {
    if (busy) return;
    setBusy(f.id);
    try {
      await fetch("/api/admin/feedbacks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: f.id, read: !f.read_at }),
      });
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  async function exportPng(f: Feedback) {
    if (exporting) return;
    setExporting(f.id);
    try {
      await exportFeedbackPng(f);
    } finally {
      setExporting(null);
    }
  }

  async function remove(f: Feedback) {
    if (busy) return;
    if (!confirm("Delete this message?")) return;
    setBusy(f.id);
    try {
      await fetch(`/api/admin/feedbacks?id=${encodeURIComponent(f.id)}`, {
        method: "DELETE",
      });
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  const chips: { key: Filter; label: string; count: number }[] = [
    { key: "all", label: "All", count: stats.total },
    { key: "unread", label: "Unread", count: stats.unread },
    { key: "named", label: "Named", count: stats.named },
    { key: "anonymous", label: "Anonymous", count: stats.anon },
  ];

  return (
    <section className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-display text-xs uppercase tracking-[0.22em] text-ink/55">
            /tellmesmtg inbox
          </p>
          <h2 className="mt-1 font-wordmark text-3xl font-bold text-ink">
            Feedback
          </h2>
          <p className="mt-1 font-display text-sm text-ink/60">
            {stats.unread} unread · {stats.total} total
          </p>
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search messages"
          className="w-full max-w-xs rounded-md border-[2px] border-ink/60 bg-white px-3 py-2 font-display text-sm text-ink placeholder:text-ink/40 focus:border-accent-deep focus:outline-none"
        />
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {chips.map((c) => {
          const active = filter === c.key;
          return (
            <button
              key={c.key}
              type="button"
              onClick={() => setFilter(c.key)}
              className={`rounded-full border-[1.5px] px-3 py-1.5 font-display text-sm transition ${
                active
                  ? "border-ink/85 bg-ink text-[var(--bg)]"
                  : "border-ink/40 bg-tinted text-ink/70 hover:border-ink/70"
              }`}
            >
              {c.label}
              <span className={`ml-2 ${active ? "text-[var(--bg)]/70" : "text-ink/50"}`}>
                {c.count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-6 space-y-3">
        {filtered.length === 0 && (
          <div className="rounded-xl border-[2px] border-dashed border-ink/30 bg-white/40 p-10 text-center font-display text-ink/50">
            No messages {filter === "all" ? "yet" : "match this filter"}.
          </div>
        )}
        <AnimatePresence initial={false}>
          {filtered.map((f) => {
            const unread = !f.read_at;
            return (
              <motion.article
                key={f.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className={`rounded-xl border-[2px] ${
                  unread ? "border-accent" : "border-ink/20"
                } bg-white p-5 transition`}
              >
                <header className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {f.sender_name ? (
                      <>
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-accent-mint/60 font-wordmark text-xs text-ink">
                          {f.sender_name.slice(0, 1).toUpperCase()}
                        </span>
                        <span className="font-wordmark text-ink">{f.sender_name}</span>
                      </>
                    ) : (
                      <>
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-tinted font-wordmark text-xs text-ink/60">
                          👻
                        </span>
                        <span className="font-wordmark text-ink/60">anonymous</span>
                      </>
                    )}
                    {unread && (
                      <span className="rounded-full bg-accent px-2 py-0.5 font-display text-[10px] uppercase tracking-widest text-white">
                        new
                      </span>
                    )}
                  </div>
                  <time className="shrink-0 font-display text-xs text-ink/50">
                    {new Date(f.created_at).toLocaleString(undefined, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </time>
                </header>
                <p className="mt-3 whitespace-pre-wrap font-display text-ink/90">
                  {f.message}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busy === f.id}
                    onClick={() => toggleRead(f)}
                    className="rounded-md border-[1.5px] border-ink/60 bg-white px-3 py-1.5 font-display text-xs text-ink/80 transition hover:border-ink/85 hover:text-ink disabled:opacity-50"
                  >
                    {unread ? "Mark as read" : "Mark as unread"}
                  </button>
                  <button
                    type="button"
                    disabled={exporting === f.id}
                    onClick={() => exportPng(f)}
                    title="Download 1080×1920 PNG for Instagram story"
                    className="rounded-md border-[1.5px] border-accent-deep/50 bg-accent/10 px-3 py-1.5 font-display text-xs text-accent-deep transition hover:border-accent-deep hover:bg-accent/20 disabled:opacity-50"
                  >
                    {exporting === f.id ? "Exporting…" : "Export PNG (story)"}
                  </button>
                  <button
                    type="button"
                    disabled={busy === f.id}
                    onClick={() => remove(f)}
                    className="rounded-md border-[1.5px] border-tl-red/40 bg-white px-3 py-1.5 font-display text-xs text-tl-red transition hover:border-tl-red disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              </motion.article>
            );
          })}
        </AnimatePresence>
      </div>
    </section>
  );
}
