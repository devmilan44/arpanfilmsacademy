import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ChevronRight, Clock, MapPin } from "lucide-react";
import { EnquireButton } from "@/components/forms/EnquireButton";
import { ButtonLink } from "@/components/ui/Button";
import { CourseVisual } from "@/components/home/CourseVisual";
import { FinalCTA } from "@/components/home/FinalCTA";
import { Reveal } from "@/components/home/Reveal";
import { SoftwareChips } from "@/components/home/SoftwareChips";
import { getActiveCourses, getSiteSettings } from "@/lib/data/public";
import { courseDescription, courseTitle } from "@/lib/seo";
import { pageMetadata } from "@/lib/seo-server";
import { breadcrumbNode, courseNode, jsonLd, organizationNode } from "@/lib/structured-data";

/**
 * Course pages are prerendered as full static HTML (generateStaticParams), so the
 * slug is read up front rather than behind a <Suspense> placeholder: that keeps a
 * real 404 status for unknown courses (no "soft 404" for search engines).
 */
export const instant = false;

/** Every active course gets its own page, prerendered as static HTML. */
export async function generateStaticParams() {
  const courses = await getActiveCourses();
  return courses.map((c) => ({ slug: c.slug }));
}

async function findCourse(slug: string) {
  const courses = await getActiveCourses();
  const index = courses.findIndex((c) => c.slug === slug);
  return { course: index >= 0 ? courses[index] : null, index, courses };
}

export async function generateMetadata({ params }: PageProps<"/courses/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [{ course }, s] = await Promise.all([findCourse(slug), getSiteSettings()]);
  if (!course) return { title: "Course not found", robots: { index: false } };
  return pageMetadata({
    title: courseTitle(course, s),
    description: courseDescription(course, s),
    path: `/courses/${course.slug}`,
    ownImage: true,
  });
}

export default async function CoursePage({ params }: PageProps<"/courses/[slug]">) {
  const { slug } = await params;
  const [{ course, index, courses }, settings] = await Promise.all([findCourse(slug), getSiteSettings()]);
  if (!course) notFound();
  const others = courses.filter((c) => c.slug !== course.slug);

  const ld = jsonLd([
    organizationNode(settings),
    courseNode(course, settings),
    breadcrumbNode([
      { name: "Home", path: "/" },
      { name: "Courses", path: "/courses" },
      { name: course.title, path: `/courses/${course.slug}` },
    ]),
  ]);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ld }} />

      <section className="relative pb-16 pt-32 sm:pb-24 sm:pt-40">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_50%_at_50%_0%,rgb(201_169_110/0.1),transparent)]" />
        <div className="container-x relative">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-1.5 text-[12.5px] text-smoke">
              <li>
                <Link href="/" className="transition-colors hover:text-gold">Home</Link>
              </li>
              <ChevronRight aria-hidden className="h-3.5 w-3.5" />
              <li>
                <Link href="/courses" className="transition-colors hover:text-gold">Courses</Link>
              </li>
              <ChevronRight aria-hidden className="h-3.5 w-3.5" />
              <li aria-current="page" className="text-mist">{course.title}</li>
            </ol>
          </nav>

          <div className="mt-8 grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
            <Reveal>
              <p className="eyebrow">Course 0{index + 1}{settings.city ? ` · ${settings.city}` : ""}</p>
              <h1 className="display mt-5 text-balance text-[2.8rem] sm:text-6xl lg:text-[4.4rem]">{course.title}</h1>
              {course.tagline && <p className="mt-5 text-[18px] text-gold-soft/90">{course.tagline}</p>}
              {course.description && (
                <p className="mt-5 max-w-xl text-pretty text-[16.5px] leading-relaxed text-mist">{course.description}</p>
              )}
              <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-[13.5px] text-mist">
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-gold" /> In-studio training{settings.city ? ` in ${settings.city}` : ""}
                </span>
                {course.duration && (
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-gold" /> {course.duration}
                  </span>
                )}
              </div>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <EnquireButton course={course.slug} source={`course-page-${course.slug}`} size="lg" className="w-full sm:w-auto" />
                <ButtonLink href={`/register?course=${course.slug}`} variant="outline" size="lg" className="w-full sm:w-auto">
                  Register now
                </ButtonLink>
              </div>
            </Reveal>
            <Reveal delay={0.1}>
              <div className="card overflow-hidden">
                <CourseVisual imageUrl={course.imageUrl} title={course.title} index={index} className="aspect-[16/11]" />
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section aria-labelledby="learn-title" className="border-y border-line bg-coal py-16 sm:py-24">
        <div className="container-x grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div>
            <p className="eyebrow">Curriculum</p>
            <h2 id="learn-title" className="display mt-4 text-4xl sm:text-5xl">
              What you’ll <em className="text-gold-soft">learn</em>
            </h2>
            <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-mist">
              Practical, project-based sessions on real footage — guided one-to-one by working editors.
            </p>
          </div>
          <div>
            {course.highlights.length > 0 && (
              <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                {course.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-3 border-b border-line pb-4 text-[15px] text-paper/90">
                    <span className="mt-[10px] h-px w-4 shrink-0 bg-gold" />
                    {h}
                  </li>
                ))}
              </ul>
            )}
            <SoftwareChips label="Software you’ll learn" className="mt-10" />
          </div>
        </div>
      </section>

      {others.length > 0 && (
        <section aria-labelledby="other-title" className="py-16 sm:py-24">
          <div className="container-x">
            <h2 id="other-title" className="display text-3xl sm:text-4xl">
              Explore other <em className="text-gold-soft">courses</em>
            </h2>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2">
              {others.map((c) => (
                <li key={c.slug}>
                  <Link
                    href={`/courses/${c.slug}`}
                    className="group flex items-center justify-between gap-4 rounded-2xl border border-line bg-white/[0.025] p-6 transition hover:border-gold/40 hover:bg-white/[0.04]"
                  >
                    <span>
                      <span className="block text-[17px] font-medium text-paper">{c.title}</span>
                      {c.tagline && <span className="mt-1 block text-[13.5px] text-mist">{c.tagline}</span>}
                    </span>
                    <ArrowRight className="h-5 w-5 shrink-0 text-mist transition group-hover:translate-x-0.5 group-hover:text-gold" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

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
