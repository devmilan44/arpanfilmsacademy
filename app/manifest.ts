import type { MetadataRoute } from "next";
import { getSiteSettings } from "@/lib/data/public";
import { homeDescription } from "@/lib/seo";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const s = await getSiteSettings();
  return {
    name: s.academyName,
    short_name: s.academyName.split(" ").slice(0, 2).join(" "),
    description: homeDescription(s),
    start_url: "/",
    display: "standalone",
    background_color: "#0a0a0b",
    theme_color: "#0a0a0b",
    lang: "en-IN",
    categories: ["education"],
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
