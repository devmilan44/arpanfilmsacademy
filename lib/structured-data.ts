import "server-only";
import { EDITING_SOFTWARE } from "@/lib/constants";
import { siteUrl } from "@/lib/utils";
import type { CourseDTO, ReelDTO, SiteSettings } from "@/types";

/**
 * schema.org JSON-LD (structured data) so Google understands the academy, its
 * courses, location and videos. Only real data from the admin is used — no
 * invented ratings, prices or dates.
 */

type Node = Record<string, unknown>;

export const orgId = () => `${siteUrl()}/#organization`;
export const websiteId = () => `${siteUrl()}/#website`;
export const courseUrl = (slug: string) => `${siteUrl()}/courses/${slug}`;

export function organizationNode(s: SiteSettings): Node {
  const url = siteUrl();
  const address = s.address
    ? {
        "@type": "PostalAddress",
        streetAddress: s.address.replace(/\s*\n\s*/g, ", "),
        ...(s.city ? { addressLocality: s.city } : {}),
        addressCountry: "IN",
      }
    : undefined;
  return {
    // A school with a physical studio: both an educational organization and a local business.
    "@type": ["EducationalOrganization", "LocalBusiness"],
    "@id": orgId(),
    name: s.academyName,
    url,
    description: s.footerDescription || s.heroDescription,
    logo: s.logoUrl || `${url}/apple-icon.png`,
    image: `${url}/opengraph-image`,
    ...(s.phone ? { telephone: s.phone } : {}),
    ...(s.email ? { email: s.email } : {}),
    ...(address ? { address } : {}),
    ...(s.mapUrl ? { hasMap: s.mapUrl } : {}),
    ...(s.city ? { areaServed: s.city } : {}),
    knowsAbout: ["Video editing", "Wedding film editing", "YouTube video editing", "YouTube story editing", "Documentary editing", ...EDITING_SOFTWARE],
    sameAs: [s.instagram, s.youtube, s.facebook, ...s.otherLinks.map((l) => l.url)].filter(Boolean),
  };
}

export function websiteNode(s: SiteSettings): Node {
  return {
    "@type": "WebSite",
    "@id": websiteId(),
    url: siteUrl(),
    name: s.academyName,
    inLanguage: "en-IN",
    publisher: { "@id": orgId() },
  };
}

export function courseNode(c: CourseDTO, s: SiteSettings): Node {
  return {
    "@type": "Course",
    "@id": `${courseUrl(c.slug)}#course`,
    url: courseUrl(c.slug),
    name: c.title,
    description: c.description || c.tagline || c.title,
    provider: { "@id": orgId() },
    inLanguage: "en",
    teaches: c.highlights.length ? c.highlights : undefined,
    ...(c.imageUrl ? { image: c.imageUrl } : {}),
    hasCourseInstance: {
      "@type": "CourseInstance",
      courseMode: "Onsite",
      ...(s.address ? { location: { "@type": "Place", name: s.academyName, address: s.address } } : {}),
      ...(c.duration ? { courseWorkload: c.duration } : {}),
    },
  };
}

export function breadcrumbNode(items: { name: string; path: string }[]): Node {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: `${siteUrl()}${it.path}`,
    })),
  };
}

/** Uploaded reel videos (only those with a real video file). */
export function videoNodes(reels: ReelDTO[], s: SiteSettings): Node[] {
  return reels
    .filter((r) => r.video)
    .map((r) => ({
      "@type": "VideoObject",
      name: r.title || `${s.academyName} reel`,
      description: r.description || r.title || `A video edit from ${s.academyName}.`,
      thumbnailUrl: r.thumbnailUrl || r.video!.posterUrl,
      contentUrl: r.video!.url,
      ...(r.createdAt ? { uploadDate: r.createdAt } : {}),
      ...(r.video!.duration ? { duration: isoDuration(r.video!.duration) } : {}),
      publisher: { "@id": orgId() },
    }));
}

function isoDuration(seconds: number) {
  const s = Math.round(seconds);
  return `PT${Math.floor(s / 60)}M${s % 60}S`;
}

/** Serialise a JSON-LD graph for a <script type="application/ld+json">. */
export function jsonLd(nodes: Node[]) {
  return JSON.stringify({ "@context": "https://schema.org", "@graph": nodes }).replace(/</g, "\\u003c");
}
