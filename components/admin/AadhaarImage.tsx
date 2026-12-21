"use client";
/* eslint-disable @next/next/no-img-element -- admin-only private images */
import { useState } from "react";
import { cn } from "@/lib/utils";

/** A private Aadhaar image, loaded through an admin-only route. `base` is e.g. "/api/admin/registrations/<id>". */
export function AadhaarImage({ base, side, label }: { base: string; side: "front" | "back"; label?: string }) {
  const src = `${base}/aadhaar-${side}`;
  const [failed, setFailed] = useState(false);
  return (
    <a
      href={src}
      target="_blank"
      rel="noopener noreferrer"
      className="group block overflow-hidden rounded-xl border border-line bg-coal"
      title="Open full size"
    >
      <div className={cn("grid place-items-center overflow-hidden", label ? "bg-white" : "aspect-[1.58]")}>
        {failed ? (
          <span className="px-4 text-center text-[12px] text-smoke">Couldn&apos;t load image. Click to try again.</span>
        ) : (
          <img src={src} alt={`Aadhaar ${side}`} loading="lazy" onError={() => setFailed(true)} className={cn("object-contain transition group-hover:scale-[1.02]", label ? "max-h-[75vh] w-auto" : "h-full w-full")} />
        )}
      </div>
      <p className="border-t border-line px-3 py-2 text-[11.5px] text-mist">{label ?? `${side === "front" ? "Front" : "Back"} side`} · open full size</p>
    </a>
  );
}
