import type { MetadataRoute } from "next";
import { getActiveCourses } from "@/lib/data/public";
import { siteUrl } from "@/lib/utils";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const url = siteUrl();
  const courses = await getActiveCourses();
  const latest = courses.map((c) => c.updatedAt).filter(Boolean).sort().at(-1);
  return [
    { url: `${url}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${url}/courses`, changeFrequency: "monthly", priority: 0.9, ...(latest ? { lastModified: latest } : {}) },
    ...courses.map((c) => ({
      url: `${url}/courses/${c.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.9,
      ...(c.updatedAt ? { lastModified: c.updatedAt } : {}),
      ...(c.imageUrl ? { images: [c.imageUrl] } : {}),
    })),
    { url: `${url}/register`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${url}/privacy`, changeFrequency: "yearly", priority: 0.2 },
  ];
}
