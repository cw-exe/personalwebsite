"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";
import {
  APP_ICON_MAP,
  IconAbout,
  IconExperience,
  IconVentures,
  IconWriting,
  IconContact,
  IconFinder,
} from "./app-icons";
import type { AppId } from "./apps";
import { desktopShortcuts, type DesktopShortcut, hero, TINT_HIGHLIGHT_CLASS } from "../content/site";
import { SpeakerToggle } from "./menu-bar";
import { useSfx } from "./sfx";

/* iOS home-screen layout used below the md: breakpoint. Renders on top of
   the shared wallpaper. Six apps in a 3×2 grid, iOS-style status bar,
   greeting card, home indicator bar. */

const APPS: Array<{ id: AppId; label: string; Icon: React.FC<{ size?: number }> }> = [
  { id: "finder",     label: "Finder",     Icon: IconFinder },
  { id: "about",      label: "About",      Icon: IconAbout },
  { id: "experience", label: "Experience", Icon: IconExperience },
  { id: "ventures",   label: "Ventures",   Icon: IconVentures },
  { id: "writing",    label: "Writing",    Icon: IconWriting },
  { id: "contact",    label: "Contact",    Icon: IconContact },
];

export function PhoneHome({ onOpen }: { onOpen: (id: AppId) => void }) {
  const reduce = useReducedMotion();
  const sfx = useSfx();
  const router = useRouter();
  const openApp = (id: AppId) => {
    sfx.play("click");
    onOpen(id);
  };

  /* Scroll-aware swipe hint: hide after user scrolls at least one grid-row's
     worth — they've clearly discovered the second page by then. */
  const scrollRef = useRef<HTMLDivElement>(null);
  const [scrolledPastHint, setScrolledPastHint] = useState(false);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => setScrolledPastHint(el.scrollTop > 60);
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const scrollToFolders = () => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.clientHeight, behavior: reduce ? "auto" : "smooth" });
  };

  const handleShortcut = ({ target, href }: DesktopShortcut) => {
    sfx.play("click");
    if (href) {
      router.push(href);
      return;
    }
    if (target === "resume") return;
    onOpen(target as AppId);
  };

  return (
    <div
      ref={scrollRef}
      className="md:hidden absolute inset-0 z-20 overflow-y-auto overscroll-contain snap-y snap-mandatory pointer-events-auto"
    >
      <section className="relative min-h-dvh flex flex-col snap-start">
      <PhoneStatusBar />

      {/* Polaroid portrait */}
      <motion.figure
        initial={reduce ? false : { opacity: 0, y: 12, rotate: -6, scale: 0.92 }}
        animate={
          reduce
            ? { opacity: 1, y: 0, rotate: -3, scale: 1 }
            : { opacity: 1, y: [0, -5, 0, 4, 0], rotate: [-3, -4.5, -3, -1.5, -3], scale: 1 }
        }
        transition={
          reduce
            ? { duration: 0 }
            : {
                opacity: { type: "spring", stiffness: 220, damping: 20, delay: 0.08 },
                scale:   { type: "spring", stiffness: 220, damping: 20, delay: 0.08 },
                y:       { duration: 6.5, repeat: Infinity, ease: "easeInOut", delay: 0.9 },
                rotate:  { duration: 7.5, repeat: Infinity, ease: "easeInOut", delay: 0.9 },
              }
        }
        whileTap={reduce ? {} : { rotate: 3, scale: 1.03 }}
        className="pointer-events-auto self-center mt-3 relative bg-white p-3 pb-9 border-[2.5px] border-ink/85 rounded-md shadow-[0_14px_30px_-12px_rgba(26,37,64,0.45),0_6px_14px_-6px_rgba(26,37,64,0.25)]"
      >
        <span
          className="absolute -top-2.5 left-1/2 -translate-x-1/2 rotate-[-5deg] w-20 h-4 bg-accent-butter/80 border border-ink/25"
          style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.06)" }}
          aria-hidden
        />
        <div className="relative w-40 h-48 rounded-sm overflow-hidden bg-tinted">
          <Image
            src={hero.portraitSrc}
            alt={hero.name}
            fill
            sizes="160px"
            priority
            className="object-cover object-top"
          />
        </div>
        <figcaption className="absolute bottom-2 left-0 right-0 text-center font-display italic text-[11.5px] text-ink/70">
          {hero.polaroidCaption}
        </figcaption>
      </motion.figure>

      {/* Greeting */}
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={reduce ? { duration: 0 } : { delay: 0.2, duration: 0.4, ease: "easeOut" }}
        className="pointer-events-auto px-6 pt-4 pb-1 text-center"
      >
        <p className="font-display text-[12px] font-medium text-ink/70 dark:text-white/75 tracking-wide">
          {hero.greeting}
          <span className="inline-block ml-1" aria-hidden>{hero.greetingEmoji}</span>
        </p>
        <h1 className="font-wordmark font-semibold text-[2.4rem] leading-[0.95] tracking-[-0.01em] text-ink dark:text-white mt-1">
          {hero.name}
        </h1>
        <p className="font-display text-[13px] text-ink dark:text-white mt-2">
          {hero.taglineWords.map((w, i) => (
            <span key={w.text}>
              <span className="relative inline-block">
                <span className="relative z-10">{w.text}</span>
                <span
                  className={`absolute left-0 right-0 bottom-0 h-[6px] z-0 rounded-full ${TINT_HIGHLIGHT_CLASS[w.tint]}`}
                  aria-hidden
                />
              </span>
              {i < hero.taglineWords.length - 1 ? "  ·  " : ""}
            </span>
          ))}
        </p>
      </motion.div>

      {/* Icon grid */}
      <ul
        className="pointer-events-auto px-5 pt-4 grid grid-cols-3 auto-rows-min gap-y-5 gap-x-2 list-none m-0"
        aria-label="Apps"
      >
        {APPS.map((app, i) => (
          <motion.li
            key={app.id}
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={
              reduce
                ? { opacity: 1, y: 0 }
                : { opacity: 1, y: [0, -4, 0, 3, 0] }
            }
            transition={
              reduce
                ? { duration: 0 }
                : {
                    opacity: { delay: 0.2 + i * 0.05, duration: 0.35, ease: "easeOut" },
                    y: {
                      duration: 5 + (i % 3) * 0.6,
                      repeat: Infinity,
                      ease: "easeInOut",
                      delay: 0.5 + (i * 0.3) % 2,
                    },
                  }
            }
          >
            <motion.button
              whileHover={reduce ? {} : { y: -4, scale: 1.06, rotate: i % 2 === 0 ? -3 : 3 }}
              whileTap={reduce ? {} : { scale: 0.88 }}
              transition={{ type: "spring", stiffness: 420, damping: 18 }}
              type="button"
              onClick={() => openApp(app.id)}
              className="flex flex-col items-center gap-1.5 w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/60 rounded-2xl p-1"
              aria-label={`Open ${app.label}`}
            >
              <app.Icon size={66} />
              <span className="font-sans text-[11.5px] font-medium text-ink bg-white/75 backdrop-blur-sm rounded px-1.5 py-0.5 border border-ink/15">
                {app.label}
              </span>
            </motion.button>
          </motion.li>
        ))}
      </ul>

      {/* Fills remaining height */}
      <div className="flex-1" aria-hidden />

      {/* "Swipe down for folders" hint — fades out once the user has scrolled */}
      <motion.button
        type="button"
        onClick={scrollToFolders}
        initial={reduce ? false : { opacity: 0, y: 4 }}
        animate={{
          opacity: scrolledPastHint ? 0 : 1,
          y: reduce ? 0 : scrolledPastHint ? 0 : [0, 6, 0],
        }}
        transition={
          reduce
            ? { duration: 0 }
            : {
                opacity: { duration: 0.35, delay: scrolledPastHint ? 0 : 0.4 },
                y: {
                  duration: 1.6,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 1,
                },
              }
        }
        aria-label="Swipe down to see folders"
        className="pointer-events-auto mb-2 self-center flex items-center gap-1.5 rounded-full border border-ink/25 bg-white/85 backdrop-blur-sm px-3 py-1.5 font-sans text-[11.5px] font-medium text-ink/75 shadow-[0_2px_0_-1px_rgba(26,37,64,0.6)]"
      >
        <span>swipe down for folders</span>
        <span aria-hidden>↓</span>
      </motion.button>

      {/* Home indicator */}
      <div className="pb-2 pt-1 flex justify-center pointer-events-none">
        <div className="w-32 h-1 rounded-full bg-ink/70 dark:bg-white/70" aria-hidden />
      </div>
      </section>

      {/* ── Second page: folders ── */}
      <section
        className="relative min-h-dvh flex flex-col snap-start px-6 pt-6 pb-10"
        aria-label="Folders"
      >
        <header className="pointer-events-auto text-center pt-2">
          <p className="font-display text-[11px] font-semibold tracking-[0.22em] text-ink/55 uppercase">
            on the desktop
          </p>
          <h2 className="font-wordmark font-semibold text-[1.9rem] leading-tight text-ink dark:text-white mt-1">
            folders
          </h2>
          <p className="font-display text-[13px] text-ink/70 dark:text-white/70 mt-1.5 max-w-xs mx-auto">
            the odds and ends scattered on my desktop. tap to open them here too.
          </p>
        </header>

        <ul
          className="pointer-events-auto mt-6 grid grid-cols-3 gap-y-5 gap-x-2 list-none m-0 p-0"
          aria-label="Desktop folders"
        >
          {desktopShortcuts.map((s, i) => (
            <motion.li
              key={s.label}
              initial={reduce ? false : { opacity: 0, y: 8 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ root: scrollRef, once: true, amount: 0.4 }}
              transition={reduce ? { duration: 0 } : { delay: i * 0.05, duration: 0.35, ease: "easeOut" }}
              className="flex justify-center"
            >
              <motion.button
                type="button"
                onClick={() => handleShortcut(s)}
                whileHover={reduce ? {} : { y: -4, scale: 1.06, rotate: i % 2 === 0 ? -3 : 3 }}
                whileTap={reduce ? {} : { scale: 0.9, rotate: -4 }}
                transition={{ type: "spring", stiffness: 420, damping: 18 }}
                className="flex flex-col items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/60 rounded-xl p-1"
                aria-label={`Open ${s.label}`}
              >
                {s.appIcon ? (
                  (() => {
                    const Icon = APP_ICON_MAP[s.appIcon];
                    return (
                      <span className="drop-shadow-sm" aria-hidden>
                        <Icon size={54} />
                      </span>
                    );
                  })()
                ) : (
                  <span className="text-[44px] leading-none drop-shadow-sm" aria-hidden>
                    {s.emoji}
                  </span>
                )}
                <span className="font-sans text-[11.5px] font-medium text-ink bg-white/80 backdrop-blur-sm rounded px-1.5 py-0.5 border border-ink/15">
                  {s.label}
                </span>
              </motion.button>
            </motion.li>
          ))}
        </ul>

        <div className="flex-1" aria-hidden />

        <div className="pointer-events-auto text-center pb-4">
          <p className="font-display text-[11.5px] text-ink/50 dark:text-white/55 italic">
            swipe back up for apps ↑
          </p>
        </div>
      </section>
    </div>
  );
}

/* ── iOS-style status bar ────────────────────────────────────── */

function formatMobileTime(d: Date) {
  const h = d.getHours() % 12 || 12;
  const m = d.getMinutes().toString().padStart(2, "0");
  return `${h}:${m}`;
}

function PhoneStatusBar() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="pointer-events-auto relative px-6 pt-3 pb-1 flex items-center justify-between text-[13px] font-semibold text-ink dark:text-white z-40">
      <span className="tabular-nums">
        {now ? formatMobileTime(now) : "\u00A0"}
      </span>
      <div className="flex items-center gap-2 text-ink/85 dark:text-white/85">
        <MobileSignalIcon />
        <MobileWifiIcon />
        <MobileBatteryIcon />
        <SpeakerToggle />
        <NightModeToggle />
      </div>
    </div>
  );
}

function MobileSignalIcon() {
  return (
    <svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor" aria-hidden>
      <rect x="0"  y="7" width="3" height="4" rx="0.5" />
      <rect x="5"  y="5" width="3" height="6" rx="0.5" />
      <rect x="10" y="3" width="3" height="8" rx="0.5" />
      <rect x="15" y="0" width="0" height="0" />
    </svg>
  );
}

function MobileWifiIcon() {
  return (
    <svg width="15" height="11" viewBox="0 0 15 11" fill="none" aria-hidden>
      <path d="M1 4c3.5-3.3 9.5-3.3 13 0"  stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.55" />
      <path d="M3 6c2.5-2.4 6.5-2.4 9 0"    stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
      <path d="M5 8c1.5-1.4 3-1.4 4.5 0"   stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="7.5" cy="10" r="0.9" fill="currentColor" />
    </svg>
  );
}

function MobileBatteryIcon() {
  return (
    <svg width="26" height="11" viewBox="0 0 26 11" fill="none" aria-hidden>
      <rect x="0.5" y="0.5" width="22" height="10" rx="2" stroke="currentColor" strokeWidth="1" opacity="0.7" />
      <rect x="23"  y="3.5" width="1.5" height="4" rx="0.5" fill="currentColor" opacity="0.5" />
      <rect x="1.5" y="1.5" width="20" height="8" rx="1.5" fill="currentColor" />
    </svg>
  );
}

function NightModeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const sfx = useSfx();
  const isDark = mounted && resolvedTheme === "dark";
  const label = isDark ? "Switch to day mode" : "Switch to night mode";

  return (
    <button
      type="button"
      onClick={() => {
        sfx.play("toggle");
        setTheme(isDark ? "light" : "dark");
      }}
      aria-label={label}
      title={label}
      className="flex items-center justify-center w-6 h-6 rounded hover:bg-ink/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40"
    >
      {isDark ? (
        <svg width="14" height="14" viewBox="0 0 15 15" fill="none" aria-hidden>
          <circle cx="7.5" cy="7.5" r="3" stroke="currentColor" strokeWidth="1.5" />
          <path
            d="M7.5 1v1.5M7.5 12.5V14M1 7.5h1.5M12.5 7.5H14M3.2 3.2l1.06 1.06M10.74 10.74l1.06 1.06M3.2 11.8l1.06-1.06M10.74 4.26l1.06-1.06"
            stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"
          />
        </svg>
      ) : (
        <svg width="14" height="14" viewBox="0 0 15 15" fill="none" aria-hidden>
          <path
            d="M12.8 9.6A6.2 6.2 0 0 1 5.4 2.2 6.2 6.2 0 1 0 12.8 9.6Z"
            stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"
          />
        </svg>
      )}
    </button>
  );
}
