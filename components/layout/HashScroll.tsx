"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * When a page opens at a #section (e.g. "/#contact" from another page), the browser
 * jumps there immediately — before sections above have streamed in, images and fonts
 * have loaded. They then grow and push the target down. This keeps the target in
 * place while the layout settles (up to ~3s), and stops as soon as the visitor
 * scrolls on their own.
 */
export function HashScroll() {
  const pathname = usePathname();
  useEffect(() => {
    const align = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      const el = id ? document.getElementById(id) : null;
      el?.scrollIntoView({ behavior: "instant", block: "start" });
      return Boolean(el);
    };

    let stop = () => {};
    const follow = () => {
      stop();
      if (!align()) return;
      let raf = 0;
      const ro = new ResizeObserver(() => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(align);
      });
      ro.observe(document.body);
      const userScroll = () => stop();
      const events = ["wheel", "touchstart", "keydown", "mousedown"] as const;
      events.forEach((e) => window.addEventListener(e, userScroll, { passive: true }));
      const timer = setTimeout(() => stop(), 3000);
      stop = () => {
        ro.disconnect();
        cancelAnimationFrame(raf);
        clearTimeout(timer);
        events.forEach((e) => window.removeEventListener(e, userScroll));
        stop = () => {};
      };
    };

    // Runs on first load and whenever we arrive on a new page with a #hash.
    // (Same-page anchor clicks keep the browser's own smooth scroll.)
    if (location.hash) follow();
    return () => stop();
  }, [pathname]);
  return null;
}
