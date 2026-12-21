import { getActiveCourses, getSiteSettings } from "@/lib/data/public";
import { OG_SIZE, ogCard } from "@/lib/og/card";

export const alt = "Video editing course";
export const size = OG_SIZE;
export const contentType = "image/png";

export async function generateStaticParams() {
  const courses = await getActiveCourses();
  return courses.map((c) => ({ slug: c.slug }));
}

export default async function CourseOgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [courses, s] = await Promise.all([getActiveCourses(), getSiteSettings()]);
  const course = courses.find((c) => c.slug === slug);
  return ogCard({
    brand: s.academyName,
    title: course?.title ?? "Video Editing Courses",
    subtitle: course?.tagline || "Practical, hands-on video editing training",
    footer: [s.city && `In-studio · ${s.city}`, course?.duration].filter(Boolean).join("  ·  "),
  });
}
