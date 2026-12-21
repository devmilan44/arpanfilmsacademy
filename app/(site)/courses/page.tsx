import type { Metadata } from "next";
import { CourseCard } from "@/components/home/CoursesSection";
import { Reveal } from "@/components/home/Reveal";
import { FinalCTA } from "@/components/home/FinalCTA";
import { EmptyState } from "@/components/ui/EmptyState";
import { getActiveCourses, getSiteSettings } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo-server";
import { breadcrumbNode, courseNode, courseUrl, jsonLd, organizationNode } from "@/lib/structured-data";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSiteSettings();
  const city = s.city ? ` in ${s.city}` : "";
  return pageMetadata({
    title: `Video Editing Courses${city}`,
    description: `Wedding Film and YouTube Story editing courses${city} at ${s.academyName} — mentor-led training on Final Cut Pro, Premiere Pro & DaVinci Resolve.`,
    path: "/courses",
  });
}

export default async function CoursesPage() {
  const [courses, settings] = await Promise.all([getActiveCourses(), getSiteSettings()]);
  const ld = jsonLd([
    organizationNode(settings),
    {
      "@type": "ItemList",
      name: "Video editing courses",
      itemListElement: courses.map((c, i) => ({ "@type": "ListItem", position: i + 1, url: courseUrl(c.slug), name: c.title })),
    },
    ...courses.map((c) => courseNode(c, settings)),
    breadcrumbNode([
      { name: "Home", path: "/" },
      { name: "Courses", path: "/courses" },
    ]),
  ]);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ld }} />
      <section className="relative pb-20 pt-36 sm:pt-44">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_50%_at_50%_0%,rgb(201_169_110/0.1),transparent)]" />
        <div className="container-x relative">
          <Reveal>
            <p className="eyebrow">Courses</p>
            <h1 className="display mt-5 max-w-3xl text-balance text-5xl sm:text-7xl">
              Learn the craft of the <em className="text-gold-soft">cut.</em>
            </h1>
            <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-mist">
              Practical, hands-on programs with personal mentorship — choose the path that matches the stories you want to tell.
            </p>
          </Reveal>
          {courses.length === 0 ? (
            <EmptyState className="mt-14" title="Courses will be announced soon" />
          ) : (
            <div className="mt-16 grid gap-6 lg:grid-cols-2">
              {courses.map((c, i) => (
                <Reveal key={c.slug} delay={i * 0.1} className="h-full">
                  <CourseCard course={c} index={i} anchorPrefix="" />
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>
      <FinalCTA
        academyName={settings.academyName}
        contact={{
          phone: settings.phone,
          email: settings.email,
          whatsapp: settings.whatsapp || settings.phone,
          address: settings.address,
          mapUrl: settings.mapUrl,
          instagram: settings.instagram,
          youtube: settings.youtube,
          facebook: settings.facebook,
        }}
      />
    </>
  );
}
