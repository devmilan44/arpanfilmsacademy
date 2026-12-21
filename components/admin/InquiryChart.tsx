"use client";
import { useState } from "react";

/**
 * 14-day inquiries bar chart — single series, so no legend.
 * Bars: #b8904a (validated vs the #17171a surface), 4px rounded tops, 2px gaps,
 * per-bar hover tooltip, and a visually-hidden table for screen readers.
 */
export function InquiryChart({ series }: { series: { date: string; count: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...series.map((s) => s.count));
  const niceMax = max <= 4 ? 4 : Math.ceil(max / 4) * 4;
  const total = series.reduce((a, s) => a + s.count, 0);
  const fmt = (d: string, long = false) =>
    new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", long ? { weekday: "short", day: "numeric", month: "short" } : { day: "numeric", month: "short" });

  return (
    <figure>
      <figcaption className="mb-5 flex items-baseline justify-between">
        <span className="text-sm font-semibold text-paper">Inquiries · last 14 days</span>
        <span className="text-[12.5px] text-mist">{total} total</span>
      </figcaption>
      <div className="flex gap-3">
        <div className="flex h-44 flex-col justify-between pb-6 text-right font-mono text-[10px] text-smoke" aria-hidden>
          {[niceMax, niceMax / 2, 0].map((v) => (
            <span key={v}>{v}</span>
          ))}
        </div>
        <div className="relative flex-1">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[calc(100%-24px)]" aria-hidden>
            {[0, 50, 100].map((p) => (
              <div key={p} className="absolute inset-x-0 border-t border-line" style={{ top: `${p}%` }} />
            ))}
          </div>
          <div className="relative flex h-44 items-end gap-[2px]" aria-hidden>
            {series.map((s, i) => (
              <div
                key={s.date}
                className="group relative flex h-full flex-1 flex-col justify-end pb-6"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
              >
                <div
                  className="w-full rounded-t-[4px] transition-opacity"
                  style={{
                    height: s.count ? `${(s.count / niceMax) * 100}%` : "2px",
                    background: s.count ? "#b8904a" : "rgb(242 237 228 / 0.08)",
                    opacity: hover === null || hover === i ? 1 : 0.45,
                  }}
                />
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[9.5px] text-smoke">
                  {i % 3 === 0 || i === series.length - 1 ? fmt(s.date) : ""}
                </span>
                {hover === i && (
                  <div className="pointer-events-none absolute bottom-[calc(100%-1rem)] left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg border border-line-strong bg-raised px-2.5 py-1.5 text-[11.5px] shadow-xl">
                    <span className="text-mist">{fmt(s.date, true)}</span>
                    <span className="ml-2 font-semibold text-paper">{s.count}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      <table className="sr-only">
        <caption>Inquiries per day</caption>
        <thead>
          <tr>
            <th>Date</th>
            <th>Inquiries</th>
          </tr>
        </thead>
        <tbody>
          {series.map((s) => (
            <tr key={s.date}>
              <td>{fmt(s.date, true)}</td>
              <td>{s.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
