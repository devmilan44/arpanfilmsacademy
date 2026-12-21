"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { cn, formatDuration } from "@/lib/utils";

const EVT = "afa:video-play";

/**
 * Lightweight testimonial player. Loads only metadata until the user presses
 * play, pauses other players when one starts, and pauses when scrolled away.
 */
export function VideoPlayer({
  src,
  poster,
  title,
  duration,
  className,
  fit = "cover",
  width,
  height,
}: {
  src: string;
  poster?: string;
  title: string;
  duration?: number;
  className?: string;
  /** "contain" shows the whole video (any orientation) over a blurred backdrop. */
  fit?: "cover" | "contain";
  /**
   * The video's size. When given, the player takes the video's own shape (no
   * empty bands), clamped between 4:5 (tall) and 16:9 (wide).
   */
  width?: number;
  height?: number;
}) {
  const ratioOf = (w?: number, h?: number) => (w && h ? Math.min(16 / 9, Math.max(4 / 5, w / h)) : null);
  const [ratio, setRatio] = useState(() => ratioOf(width, height));
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [started, setStarted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [buffering, setBuffering] = useState(false);
  const id = useRef(useId());

  useEffect(() => {
    const onOther = (e: Event) => {
      if ((e as CustomEvent).detail !== id.current) ref.current?.pause();
    };
    window.addEventListener(EVT, onOther);
    const el = ref.current;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) el?.pause();
    }, { threshold: 0.2 });
    if (el) io.observe(el);
    return () => {
      window.removeEventListener(EVT, onOther);
      io.disconnect();
    };
  }, []);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      window.dispatchEvent(new CustomEvent(EVT, { detail: id.current }));
      setStarted(true);
      void v.play().catch(() => setPlaying(false));
    } else {
      v.pause();
    }
  };

  return (
    <div
      className={cn("group/video relative overflow-hidden bg-black", className)}
      style={ratio ? { aspectRatio: String(ratio) } : undefined}
    >
      {fit === "contain" && poster && (
        // eslint-disable-next-line @next/next/no-img-element -- decorative blurred backdrop
        <img src={poster} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover opacity-45 blur-2xl" />
      )}
      <video
        ref={ref}
        src={src}
        poster={poster || undefined}
        preload="none"
        playsInline
        muted={muted}
        className={cn("relative h-full w-full", fit === "contain" ? "object-contain" : "object-cover")}
        onLoadedMetadata={(e) => {
          // The real (rotation-corrected) size, in case the stored one is off.
          if (ratio) setRatio(ratioOf(e.currentTarget.videoWidth, e.currentTarget.videoHeight) ?? ratio);
        }}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onWaiting={() => setBuffering(true)}
        onPlaying={() => setBuffering(false)}
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          if (v.duration) setProgress(v.currentTime / v.duration);
        }}
        onClick={toggle}
        aria-label={`Video testimonial from ${title}`}
      />
      {!started && <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20" />}

      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "Pause video" : "Play video"}
        className={cn(
          "absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-paper/30 bg-black/35 text-paper backdrop-blur-md transition duration-500",
          "hover:scale-105 hover:border-gold hover:bg-gold hover:text-ink",
          playing && "opacity-0 group-hover/video:opacity-100 focus-visible:opacity-100",
        )}
      >
        {buffering ? (
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
        ) : playing ? (
          <Pause className="h-5 w-5 fill-current" />
        ) : (
          <Play className="ml-0.5 h-6 w-6 fill-current" />
        )}
      </button>

      {!started && duration ? (
        <span className="absolute bottom-3 right-3 rounded-full bg-black/55 px-2 py-0.5 font-mono text-[10.5px] text-paper/90 backdrop-blur">
          {formatDuration(duration)}
        </span>
      ) : null}

      {started && (
        <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 bg-gradient-to-t from-black/80 to-transparent px-3 pb-2.5 pt-8">
          <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-paper/20">
            <div className="h-full bg-gold transition-[width] duration-200" style={{ width: `${progress * 100}%` }} />
          </div>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? "Unmute" : "Mute"}
            className="text-paper/80 hover:text-paper"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      )}
    </div>
  );
}
