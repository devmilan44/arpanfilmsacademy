import { getSiteSettings } from "@/lib/data/public";
import { OG_SIZE, ogCard } from "@/lib/og/card";

export const alt = "Professional video editing training — Wedding Film & YouTube Story editing";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function OgImage() {
  const s = await getSiteSettings();
  return ogCard({
    brand: s.academyName,
    title: s.heroHeading,
    subtitle: "Wedding Film · YouTube Story Editing — Hands-on Training",
    footer: ["Final Cut Pro · Premiere Pro · DaVinci Resolve", s.city].filter(Boolean).join("  ·  "),
  });
}
