"use client";
import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";

/**
 * A stylised editing-timeline vignette — the academy's craft, rendered in UI.
 * Purely decorative; hidden from assistive tech.
 */
const TRACKS = [
  { id: "V2", clips: [[8, 18], [40, 22], [70, 14]], tone: "bg-gold/25 border-gold/40" },
  { id: "V1", clips: [[0, 24], [25, 19], [45, 28], [74, 26]], tone: "bg-paper/12 border-paper/25" },
  { id: "A1", clips: [[0, 52], [53, 47]], tone: "bg-sky-300/10 border-sky-300/25", wave: true },
  { id: "A2", clips: [[12, 30], [60, 32]], tone: "bg-emerald-300/10 border-emerald-300/20", wave: true },
];

function tc(frame: number) {
  const f = frame % 24;
  const s = Math.floor(frame / 24);
  return `00:${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}:${String(f).padStart(2, "0")}`;
}

/** Golden-hour silhouette of a couple on a ridge, veil catching the wind. */
function WeddingScene() {
  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
      <defs>
        <linearGradient id="ht-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#100e0c" />
          <stop offset="0.45" stopColor="#2a2117" />
          <stop offset="0.68" stopColor="#6e5535" />
          <stop offset="0.74" stopColor="#8a6a40" />
        </linearGradient>
        <radialGradient id="ht-sun" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#f6e2b4" stopOpacity="0.95" />
          <stop offset="0.25" stopColor="#e2c28a" stopOpacity="0.6" />
          <stop offset="1" stopColor="#c9a96e" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ht-flare" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#e2cfa6" stopOpacity="0" />
          <stop offset="0.5" stopColor="#f2e2bd" stopOpacity="0.55" />
          <stop offset="1" stopColor="#e2cfa6" stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect width="1600" height="900" fill="url(#ht-sky)" />
      {/* Sun + glow, sitting low behind the couple */}
      <circle cx="810" cy="610" r="330" fill="url(#ht-sun)" opacity="0.55" />
      <circle cx="810" cy="610" r="92" fill="#f1dcae" opacity="0.5" />
      <rect x="260" y="607" width="1100" height="3" fill="url(#ht-flare)" />

      {/* Birds */}
      <g fill="none" stroke="#0d0b09" strokeWidth="3" strokeLinecap="round" opacity="0.7">
        <path d="M1130 300 q10 -10 20 0 q10 -10 20 0" />
        <path d="M1190 270 q7 -7 14 0 q7 -7 14 0" />
      </g>

      {/* Distant hills */}
      <path d="M0 600 C200 560 420 592 600 578 C820 560 1000 602 1200 572 C1380 548 1500 582 1600 566 L1600 900 L0 900 Z" fill="#2a2014" opacity="0.85" />
      <path d="M0 632 C260 600 480 640 700 628 C940 616 1180 646 1400 620 C1500 610 1560 616 1600 622 L1600 900 L0 900 Z" fill="#17120c" />
      {/* Foreground ridge */}
      <path d="M0 668 C300 646 600 660 800 650 C1000 640 1300 652 1600 672 L1600 900 L0 900 Z" fill="#0a0908" />

      {/* Couple */}
      <g fill="#0a0908">
        {/* Groom */}
        <circle cx="760" cy="428" r="22" />
        <path d="M750 446 h20 v12 h-20 z" />
        <path d="M730 460 Q760 448 790 460 L794 548 L783 652 L767 652 L763 566 L757 566 L753 652 L737 652 L726 548 Z" />
        <path d="M788 470 Q802 508 822 532" stroke="#0a0908" strokeWidth="15" strokeLinecap="round" fill="none" />
        {/* Bride */}
        <path d="M858 432 C900 446 952 506 990 612 C962 572 918 520 872 468 Z" fill="#e9d6ae" opacity="0.22" />
        <circle cx="850" cy="440" r="20" />
        <circle cx="863" cy="430" r="10" />
        <path d="M843 456 h14 v12 h-14 z" />
        <path d="M832 468 Q850 459 868 468 L864 528 L836 528 Z" />
        <path d="M836 524 L864 524 C880 578 902 618 926 654 L800 654 C814 618 826 578 836 524 Z" />
        <path d="M836 478 Q828 508 822 532" stroke="#0a0908" strokeWidth="12" strokeLinecap="round" fill="none" />
      </g>
      {/* Rim light on the couple */}
      <g fill="none" stroke="#f1dcae" strokeOpacity="0.35" strokeWidth="2">
        <path d="M741 416 A22 22 0 0 1 778 418" />
        <path d="M833 430 A20 20 0 0 1 868 432" />
      </g>
    </svg>
  );
}

export function HeroTimeline() {
  const reduce = useReducedMotion();
  const [frame, setFrame] = useState(1440);
  useEffect(() => {
    if (reduce) return;
    const id = setInterval(() => setFrame((f) => f + 1), 1000 / 24);
    return () => clearInterval(id);
  }, [reduce]);

  return (
    <motion.div
      aria-hidden
      initial={reduce ? false : { opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 1.3, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="relative hidden lg:block"
    >
      <div className="absolute -inset-10 rounded-[3rem] bg-[radial-gradient(closest-side,rgb(201_169_110/0.12),transparent)]" />
      <div className="relative overflow-hidden rounded-3xl border border-line-strong bg-coal/80 shadow-[0_40px_120px_-40px_rgb(0_0_0/0.9)] backdrop-blur-xl">
        {/* Viewer */}
        <div className="relative aspect-[16/9] overflow-hidden border-b border-line bg-[#0e0d0b]">
          {/* The "footage": a golden-hour wedding frame with a slow Ken Burns push-in */}
          <motion.div
            className="absolute inset-0"
            initial={{ scale: 1 }}
            animate={reduce ? undefined : { scale: [1, 1.07] }}
            transition={{ duration: 14, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" }}
            style={{ transformOrigin: "50% 62%" }}
          >
            <WeddingScene />
          </motion.div>

          {/* Grade + legibility */}
          <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_45%,transparent_45%,rgb(0_0_0/0.55))]" />
          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/60 to-transparent" />

          {/* Viewfinder overlay */}
          <div className="absolute inset-x-[7%] bottom-[8%] top-[17%]">
            <div className="absolute inset-y-0 left-1/3 w-px bg-paper/[0.06]" />
            <div className="absolute inset-y-0 left-2/3 w-px bg-paper/[0.06]" />
            <div className="absolute inset-x-0 top-1/3 h-px bg-paper/[0.06]" />
            <div className="absolute inset-x-0 top-2/3 h-px bg-paper/[0.06]" />
            <span className="absolute left-0 top-0 h-3 w-3 border-l border-t border-paper/40" />
            <span className="absolute right-0 top-0 h-3 w-3 border-r border-t border-paper/40" />
            <span className="absolute bottom-0 left-0 h-3 w-3 border-b border-l border-paper/40" />
            <span className="absolute bottom-0 right-0 h-3 w-3 border-b border-r border-paper/40" />
          </div>
          {/* Focus box locked on the couple */}
          <motion.div
            className="absolute left-1/2 top-[59%] h-[32%] w-[15%] -translate-x-1/2 -translate-y-1/2"
            initial={{ opacity: 0.9 }}
            animate={reduce ? undefined : { opacity: [0.9, 0.45, 0.9] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
          >
            <span className="absolute left-0 top-0 h-2 w-2 border-l border-t border-gold" />
            <span className="absolute right-0 top-0 h-2 w-2 border-r border-t border-gold" />
            <span className="absolute bottom-0 left-0 h-2 w-2 border-b border-l border-gold" />
            <span className="absolute bottom-0 right-0 h-2 w-2 border-b border-r border-gold" />
          </motion.div>

          <p className="absolute bottom-[10%] left-1/2 -translate-x-1/2 whitespace-nowrap font-display text-lg italic text-paper/90 [text-shadow:0_2px_12px_rgb(0_0_0/0.8)]">
            “and that’s where our story began…”
          </p>
          <span className="absolute right-4 top-4 font-mono text-[10px] tracking-widest text-paper/60">{tc(frame)}</span>
          <span className="absolute left-4 top-4 flex items-center gap-1.5 font-mono text-[10px] tracking-widest text-paper/60">
            <span className="h-1.5 w-1.5 rounded-full bg-danger" /> 4K · 24 FPS
          </span>
        </div>

        {/* Timeline */}
        <div className="relative space-y-1.5 p-4">
          <div className="mb-2 flex justify-between font-mono text-[9px] text-smoke">
            {["00:00", "00:15", "00:30", "00:45", "01:00", "01:15"].map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
          {TRACKS.map((t) => (
            <div key={t.id} className="flex items-center gap-2">
              <span className="w-6 font-mono text-[9px] text-smoke">{t.id}</span>
              <div className="relative h-7 flex-1 rounded-md bg-white/[0.02]">
                {t.clips.map(([l, w], i) => (
                  <div
                    key={i}
                    className={`absolute inset-y-0.5 overflow-hidden rounded-[5px] border ${t.tone}`}
                    style={{ left: `${l}%`, width: `${w}%` }}
                  >
                    {t.wave && (
                      <svg viewBox="0 0 100 20" preserveAspectRatio="none" className="h-full w-full opacity-50">
                        <path
                          d={`M0 10 ${Array.from({ length: 50 }, (_, k) => `L${k * 2} ${(10 + Math.sin(k * 1.3 + i) * (3 + ((k * 7) % 5))).toFixed(2)}`).join(" ")}`}
                          stroke="currentColor"
                          fill="none"
                          strokeWidth="0.8"
                          className="text-paper"
                        />
                      </svg>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
          {/* Playhead */}
          <motion.div
            className="pointer-events-none absolute bottom-3 top-8 w-px bg-gold shadow-[0_0_12px_rgb(201_169_110/0.8)]"
            initial={{ left: "18%" }}
            animate={reduce ? undefined : { left: ["18%", "92%"] }}
            transition={{ duration: 14, repeat: Infinity, ease: "linear" }}
          >
            <span className="absolute -left-[5px] -top-1.5 h-2.5 w-[11px] rounded-sm bg-gold" />
          </motion.div>
        </div>
      </div>

      {/* Floating note */}
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.1, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className="absolute -bottom-6 -left-8 rounded-2xl border border-line-strong bg-raised/90 px-5 py-4 shadow-2xl backdrop-blur"
      >
        <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-gold">Learn by doing</p>
        <p className="mt-1 text-sm text-paper">Edit real footage from day one</p>
      </motion.div>
    </motion.div>
  );
}
