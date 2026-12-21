import type { CourseDTO, SiteSettings } from "@/types";

/**
 * Search-engine text, built from the admin settings. Pure functions — shared by
 * the page metadata (server) and the live Google preview in the admin (client).
 */

type SeoInput = Pick<SiteSettings, "academyName" | "city" | "seoTitle" | "seoDescription">;

const inCity = (s: Pick<SiteSettings, "city">) => (s.city ? ` in ${s.city}` : "");

/** Home page <title>. Kept short so Google shows it whole (~60 characters). */
export function homeTitle(s: SeoInput) {
  return s.seoTitle || `${s.academyName} — Video Editing Courses${inCity(s)}`;
}

/** Home page meta description (~155 characters). */
export function homeDescription(s: SeoInput) {
  return (
    s.seoDescription ||
    `Learn Wedding Film & YouTube Story editing${inCity(s)} at ${s.academyName}. ` +
      `Hands-on training on Final Cut Pro, Premiere Pro & DaVinci Resolve.`
  );
}

export function courseTitle(c: Pick<CourseDTO, "title">, s: Pick<SiteSettings, "city">) {
  return `${c.title} Course${inCity(s)}`;
}

export function courseDescription(c: Pick<CourseDTO, "title" | "tagline" | "description">, s: SeoInput) {
  const base = sentence(c.tagline || `Learn ${c.title} with practical, hands-on training`);
  return clip(
    `${base} Hands-on ${c.title} course${inCity(s)} at ${s.academyName} — Final Cut Pro, Premiere Pro & DaVinci Resolve.`,
    160,
  );
}

const sentence = (t: string) => (/[.!?]$/.test(t.trim()) ? t.trim() : `${t.trim()}.`);

export function clip(text: string, max: number) {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ") > max * 0.6 ? cut.lastIndexOf(" ") : cut.length)}…`;
}
