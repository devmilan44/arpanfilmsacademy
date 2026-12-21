"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Native scroll-snap carousel, kept inside the page's content width.
 * Swipe on touch, arrows + keyboard on desktop, and gentle auto-scroll that
 * pauses whenever the visitor is interacting with it.
 */
export function Carousel({
  children,
  label,
  className,
  autoPlay = true,
  interval = 4500,
}: {
  children: ReactNode;
  label: string;
  className?: string;
  autoPlay?: boolean;
  /** Milliseconds between automatic steps. */
  interval?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 });
  }, []);

  useEffect(() => {
    update();
    const el = ref.current;
    if (!el) return;
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, [update]);

  /** Width of one card plus the gap, so each step moves exactly one card. */
  const step = () => {
    const el = ref.current;
    const first = el?.firstElementChild as HTMLElement | null;
    if (!el || !first) return 300;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    return first.getBoundingClientRect().width + gap;
  };

  const scroll = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * step(), behavior: "smooth" });
  };

  /** Bring a selected card fully into view by moving it to the front of the row. */
  const reveal = (card: HTMLElement) => {
    const el = ref.current;
    if (!el) return;
    const view = el.getBoundingClientRect();
    const r = card.getBoundingClientRect();
    if (r.left >= view.left - 1 && r.right <= view.right + 1) return; // already fully visible
    const max = el.scrollWidth - el.clientWidth;
    el.scrollTo({ left: Math.min(max, Math.max(0, el.scrollLeft + r.left - view.left)), behavior: "smooth" });
  };

  // ── Mouse drag (touch already swipes natively) ─────────────────
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  // Visitor activity — auto-scroll waits while someone is using the carousel.
  const hovering = useRef(false);
  const lastInteraction = useRef(0);
  const markInteraction = () => {
    lastInteraction.current = Date.now();
  };

  // ── Horizontal wheel / trackpad: one card per gesture ─────────
  // With mandatory snapping, small wheel steps snap straight back to the same
  // card, so handle sideways scrolling (trackpad swipe, Shift + wheel) ourselves.
  // Plain vertical wheel keeps scrolling the page.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let acc = 0;
    let lockedUntil = 0;
    const onWheel = (e: WheelEvent) => {
      const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
      if (Math.abs(dx) <= Math.abs(e.shiftKey ? 0 : e.deltaY)) return; // mostly vertical → page scroll
      e.preventDefault();
      lastInteraction.current = Date.now();
      const now = Date.now();
      if (now < lockedUntil) return; // one step per swipe (trackpads fire many events)
      acc += dx;
      if (Math.abs(acc) < 30) return;
      const dir = acc > 0 ? 1 : -1;
      acc = 0;
      lockedUntil = now + 450;
      const max = el.scrollWidth - el.clientWidth;
      const view = el.getBoundingClientRect().left;
      const stops = [...new Set([...el.children].map((c) =>
        Math.round(Math.min(max, Math.max(0, el.scrollLeft + c.getBoundingClientRect().left - view))),
      ))].sort((a, b) => a - b);
      const cur = el.scrollLeft;
      const next = dir > 0 ? stops.find((s) => s > cur + 4) : [...stops].reverse().find((s) => s < cur - 4);
      if (next !== undefined) el.scrollTo({ left: next, behavior: "smooth" });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // ── Auto-scroll ────────────────────────────────────────────────

  useEffect(() => {
    const el = ref.current;
    if (!el || !autoPlay) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let inView = false;
    const io = new IntersectionObserver(([e]) => (inView = e.isIntersecting), { threshold: 0.35 });
    io.observe(el);

    const timer = window.setInterval(() => {
      if (!inView || document.hidden || hovering.current) return;
      if (el.contains(document.activeElement)) return; // keyboard users
      if (Date.now() - lastInteraction.current < interval * 2) return; // just swiped / clicked
      // Don't move away from a video someone chose to watch, or is listening to.
      const watching = [...el.querySelectorAll("video")].some(
        (v) => !v.paused && (!v.muted || Boolean(v.dataset.userPlay)),
      );
      if (watching) return;
      if (el.scrollWidth <= el.clientWidth + 8) return; // everything already fits

      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 8;
      el.scrollTo({ left: atEnd ? 0 : el.scrollLeft + step(), behavior: "smooth" });
    }, interval);

    return () => {
      window.clearInterval(timer);
      io.disconnect();
    };
  }, [autoPlay, interval]);

  return (
    <div className={cn("container-x", className)}>
      <div className="mb-6 flex justify-end gap-2">
        <button
          type="button"
          onClick={() => {
            markInteraction();
            scroll(-1);
          }}
          disabled={edges.start}
          aria-label="Previous"
          className="grid h-11 w-11 place-items-center rounded-full border border-line-strong text-paper transition hover:border-gold/60 hover:text-gold disabled:opacity-30"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => {
            markInteraction();
            scroll(1);
          }}
          disabled={edges.end}
          aria-label="Next"
          className="grid h-11 w-11 place-items-center rounded-full border border-line-strong text-paper transition hover:border-gold/60 hover:text-gold disabled:opacity-30"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
      <div className="relative">
      <div
        ref={ref}
        role="region"
        aria-roledescription="carousel"
        aria-label={label}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") scroll(1);
          if (e.key === "ArrowLeft") scroll(-1);
        }}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") hovering.current = true;
        }}
        onPointerLeave={() => {
          hovering.current = false;
        }}
        onPointerDown={(e) => {
          markInteraction();
          const el = ref.current;
          if (!el || e.pointerType !== "mouse" || e.button !== 0) return;
          if ((e.target as HTMLElement).closest("button, a, input, textarea, select")) return;
          drag.current = { x: e.clientX, left: el.scrollLeft, moved: false };
        }}
        onPointerMove={(e) => {
          const el = ref.current;
          const d = drag.current;
          if (!el || !d) return;
          const dx = e.clientX - d.x;
          if (!d.moved && Math.abs(dx) < 6) return;
          if (!d.moved) {
            d.moved = true;
            el.setPointerCapture(e.pointerId);
            // Follow the mouse 1:1 while dragging; snapping resumes on release.
            el.style.scrollSnapType = "none";
            el.style.scrollBehavior = "auto";
            el.style.cursor = "grabbing";
          }
          el.scrollLeft = d.left - dx;
        }}
        onPointerUp={(e) => {
          const el = ref.current;
          const d = drag.current;
          drag.current = null;
          if (!el || !d?.moved) return;
          suppressClick.current = true; // a drag is not a click
          el.releasePointerCapture?.(e.pointerId);
          el.style.cursor = "";
          el.style.scrollBehavior = "";
          // Settle on a real stop — each card's start, plus the very end of the row
          // (which isn't a whole number of cards away) — leaning in the drag direction.
          const max = el.scrollWidth - el.clientWidth;
          const view = el.getBoundingClientRect().left;
          const stops = [...el.children].map((c) =>
            Math.min(max, Math.max(0, el.scrollLeft + c.getBoundingClientRect().left - view)),
          );
          const dir = Math.sign(el.scrollLeft - d.left);
          const aim = el.scrollLeft + dir * step() * 0.3;
          const target = stops.reduce((a, b) => (Math.abs(b - aim) < Math.abs(a - aim) ? b : a), 0);
          el.scrollTo({ left: target, behavior: "smooth" });
          window.setTimeout(() => {
            el.style.scrollSnapType = "";
          }, 450);
        }}
        onClickCapture={(e) => {
          if (suppressClick.current) {
            suppressClick.current = false;
            e.preventDefault();
            e.stopPropagation();
            return;
          }
          // Selecting a card (e.g. tapping a half-visible video) slides it into view.
          const el = ref.current;
          const card = [...(el?.children ?? [])].find((c) => c.contains(e.target as Node)) as HTMLElement | undefined;
          if (card) {
            markInteraction();
            reveal(card);
          }
        }}
        onDragStart={(e) => e.preventDefault()}
        onWheel={markInteraction}
        onTouchStart={markInteraction}
        // Soft edges: cards fade out where more content continues (see .carousel-fade).
        style={{ "--fade-l": edges.start ? "0px" : undefined, "--fade-r": edges.end ? "0px" : undefined } as CSSProperties}
        className="carousel-fade no-scrollbar flex cursor-grab snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth rounded-[1.6rem] pb-4 select-none sm:gap-5"
      >
        {children}
      </div>
      {/* A light blur over each edge, shown only when there is more to scroll that way. */}
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-y-0 left-0 w-10 backdrop-blur-[3px] transition-opacity duration-500 [mask-image:linear-gradient(90deg,#000,transparent)] sm:w-16",
          edges.start ? "opacity-0" : "opacity-100",
        )}
      />
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-y-0 right-0 w-10 backdrop-blur-[3px] transition-opacity duration-500 [mask-image:linear-gradient(270deg,#000,transparent)] sm:w-16",
          edges.end ? "opacity-0" : "opacity-100",
        )}
      />
      </div>
    </div>
  );
}
