"use client";
/* eslint-disable @next/next/no-img-element -- admin-uploaded logo (Cloudinary) */
import { useEffect, useRef, useState } from "react";
import { Play, Volume2, VolumeX } from "lucide-react";
import { InstagramIcon } from "@/components/icons/Brand";
import { EmptyState } from "@/components/ui/EmptyState";
import { buttonClass } from "@/components/ui/Button";
import { ApertureMark } from "@/components/layout/Logo";
import { cn } from "@/lib/utils";
import type { ReelDTO } from "@/types";
import { Carousel } from "./Carousel";

const PLAY_EVENT = "afa:reel-play";

/** Full-bleed vertical (9:16) video frame, the same for every card. */
const MEDIA_BOX = "relative aspect-[9/16] w-full overflow-hidden bg-black";

type Brand = { academyName: string; handle: string; logoUrl: string };

export function ReelsShowcase({
  reels: allReels,
  instagram,
  handle,
  academyName,
  logoUrl = "",
}: {
  reels: ReelDTO[];
  instagram: string;
  handle: string;
  academyName: string;
  logoUrl?: string;
}) {
  // Only reels with an uploaded video are shown.
  const reels = allReels.filter((r) => r.video);
  if (reels.length === 0) {
    return (
      <div className="container-x">
        <EmptyState
          icon={<InstagramIcon className="h-5 w-5" />}
          title="Our latest reels are coming soon"
          description={`Follow ${handle || academyName} on Instagram for behind-the-scenes moments and our newest edits.`}
          action={
            instagram ? (
              <a href={instagram} target="_blank" rel="noopener noreferrer" className={buttonClass("outline", "sm")}>
                <InstagramIcon className="h-4 w-4" /> {handle ? `Follow ${handle}` : "Follow on Instagram"}
              </a>
            ) : undefined
          }
        />
      </div>
    );
  }

  const brand: Brand = { academyName, handle, logoUrl };
  return (
    <Carousel label="Instagram reels">
      {reels.map((r) => (
        <ReelCard key={r.id} reel={r} brand={brand} />
      ))}
    </Carousel>
  );
}

function ReelCard({ reel, brand }: { reel: ReelDTO; brand: Brand }) {
  return (
    <article className="group/reel flex w-[80vw] max-w-[320px] shrink-0 snap-start flex-col overflow-hidden rounded-[1.6rem] border border-line-strong bg-[linear-gradient(180deg,#16171c,#0f1013)] shadow-[0_30px_60px_-30px_rgb(0_0_0/0.9)] transition-colors duration-500 hover:border-gold/35 sm:w-[320px]">
      {/* Profile bar */}
      <header className="flex items-center gap-3 px-4 py-3.5">
        <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-gold to-gold-deep p-[1.5px]">
          <span className="grid h-full w-full place-items-center overflow-hidden rounded-full bg-coal">
            {brand.logoUrl ? (
              <img src={brand.logoUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <ApertureMark className="h-5 w-5 text-gold" />
            )}
          </span>
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold text-paper">{brand.academyName}</p>
          <p className="truncate text-[11.5px] text-mist">{reel.title || brand.handle || "Academy reel"}</p>
        </div>
      </header>

      <ReelVideo reel={reel} />

      {reel.description && (
        <p className="line-clamp-2 px-4 py-3.5 text-[13px] leading-relaxed text-mist">{reel.description}</p>
      )}
    </article>
  );
}

/**
 * The reel video (uploaded to Cloudinary): plays muted on hover on desktop, and
 * automatically while in view on touch screens. One at a time.
 */
function ReelVideo({ reel }: { reel: ReelDTO }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const video = reel.video!;

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    const onOther = (e: Event) => {
      if ((e as CustomEvent).detail !== reel.id) v.pause();
    };
    window.addEventListener(PLAY_EVENT, onOther);

    // Touch screens: play the card that is (mostly) on screen.
    let io: IntersectionObserver | undefined;
    if (!canHover && !reduce) {
      io = new IntersectionObserver(
        ([e]) => {
          if (e.intersectionRatio >= 0.6) void start(v, reel.id);
          else v.pause();
        },
        { threshold: [0, 0.6, 1] },
      );
      io.observe(v);
    }
    return () => {
      window.removeEventListener(PLAY_EVENT, onOther);
      io?.disconnect();
    };
  }, [reel.id]);

  const onEnter = () => {
    const v = ref.current;
    if (!v || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // A video the visitor clicked keeps playing; hover previews don't take over
    // (e.g. when the carousel slides another card under the mouse).
    const clicked = document.querySelector<HTMLVideoElement>('video[data-user-play="click"]');
    if (clicked && clicked !== v && !clicked.paused) return;
    void start(v, reel.id, "hover");
  };
  const onLeave = () => {
    const v = ref.current;
    if (!v || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (v.dataset.userPlay === "click") return; // clicked videos play until paused
    v.pause();
  };

  return (
    <div className={MEDIA_BOX} onPointerEnter={onEnter} onPointerLeave={onLeave}>
      <video
        ref={ref}
        src={video.url}
        poster={reel.thumbnailUrl || video.posterUrl}
        muted={muted}
        loop
        playsInline
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={(e) => {
          setPlaying(false);
          delete e.currentTarget.dataset.userPlay;
        }}
        onClick={(e) => {
          const v = e.currentTarget;
          if (v.paused || v.dataset.userPlay !== "click") void start(v, reel.id, "click");
          else v.pause();
        }}
        className="absolute inset-0 h-full w-full cursor-pointer object-cover"
        aria-label={reel.title || "Academy reel"}
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/60 to-transparent" />
      <span
        className={cn(
          "pointer-events-none absolute left-1/2 top-1/2 grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-paper/30 bg-black/35 text-paper backdrop-blur-md transition-opacity duration-300",
          playing ? "opacity-0" : "opacity-100",
        )}
      >
        <Play className="ml-0.5 h-5 w-5 fill-current" />
      </span>
      <button
        type="button"
        onClick={() => setMuted((m) => !m)}
        aria-label={muted ? "Unmute reel" : "Mute reel"}
        className="absolute bottom-3 right-3 grid h-9 w-9 place-items-center rounded-full bg-black/55 text-paper backdrop-blur transition-colors hover:bg-black/75"
      >
        {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
      </button>
    </div>
  );
}

/**
 * `by`: how the visitor started it. The carousel won't auto-scroll away from a
 * video the visitor started, and a clicked video takes priority over hover previews.
 */
async function start(v: HTMLVideoElement, id: string, by?: "hover" | "click") {
  if (by) v.dataset.userPlay = by;
  window.dispatchEvent(new CustomEvent(PLAY_EVENT, { detail: id }));
  try {
    await v.play();
  } catch {
    /* autoplay refused (e.g. data saver) — the play overlay stays visible */
  }
}
