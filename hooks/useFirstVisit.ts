"use client";
import { useEffect, useState } from "react";

const KEY = "afa:inquiry-popup-seen";

/** True once, after `delayMs`, for visitors who haven't seen the popup before. */
export function useFirstVisit(enabled: boolean, delayMs: number) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let seen = false;
    try {
      seen = localStorage.getItem(KEY) === "1";
    } catch {
      /* storage blocked */
    }
    if (seen) return;
    const t = setTimeout(() => setShow(true), delayMs);
    return () => clearTimeout(t);
  }, [enabled, delayMs]);
  return show;
}

export function markPopupSeen() {
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    /* ignore */
  }
}
