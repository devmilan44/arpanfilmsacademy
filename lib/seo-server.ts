import "server-only";
import type { Metadata } from "next";
import { getSiteSettings } from "@/lib/data/public";

/**
 * Metadata for an inner page: its own canonical URL plus Open Graph / Twitter
 * tags (without these a page would inherit the home page's share preview).
 */
export async function pageMetadata({
  title,
  description,
  path,
  noindex = false,
  ownImage = false,
}: {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
  /** The route has its own opengraph-image file — don't set the default image. */
  ownImage?: boolean;
}): Promise<Metadata> {
  const s = await getSiteSettings();
  const full = `${title} · ${s.academyName}`;
  const image = ownImage ? {} : { images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: s.academyName }] };
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: s.academyName,
      title: full,
      description,
      url: path,
      locale: "en_IN",
      ...image,
    },
    twitter: { card: "summary_large_image", title: full, description, ...(ownImage ? {} : { images: ["/opengraph-image"] }) },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}
