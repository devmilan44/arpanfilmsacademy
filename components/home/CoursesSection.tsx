import Link from "next/link";
import { ArrowUpRight, Clock, MapPin } from "lucide-react";
import { EnquireButton } from "@/components/forms/EnquireButton";
import { EmptyState } from "@/components/ui/EmptyState";
import type { CourseDTO } from "@/types";
import { CourseVisual } from "./CourseVisual";
import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";
import { SoftwareChips } from "./SoftwareChips";

export function CourseCard({ course, index, anchorPrefix = "course-" }: { course: CourseDTO; index: number; anchorPrefix?: string }) {
  return (
    <article
      id={`${anchorPrefix}${course.slug}`}
      className="group card relative flex h-full flex-col overflow-hidden transition-colors duration-500 hover:border-gold/30"
    >
      <CourseVisual imageUrl={course.imageUrl} title={course.title} index={index} className="aspect-[16/10]" />
      <div className="relative -mt-16 flex flex-1 flex-col p-7 sm:p-9">
        <span className="font-mono text-[11px] tracking-[0.3em] text-gold">COURSE 0{index + 1}</span>
        <h3 className="display mt-3 text-[2.3rem] sm:text-[2.7rem]">
          <Link href={`/courses/${course.slug}`} className="transition-colors duration-300 hover:text-gold-soft">
            {course.title}
          </Link>
        </h3>
        {course.tagline && <p className="mt-2 text-[15px] text-gold-soft/90">{course.tagline}</p>}
        {course.description && <p className="mt-4 text-pretty leading-relaxed text-mist">{course.description}</p>}

        {course.highlights.length > 0 && (
          <ul className="mt-7 grid gap-x-6 gap-y-3 border-t border-line pt-7 sm:grid-cols-2">
            {course.highlights.map((h) => (
              <li key={h} className="flex items-start gap-3 text-[14px] text-paper/90">
                <span className="mt-[9px] h-px w-3.5 shrink-0 bg-gold" />
                {h}
              </li>
            ))}
          </ul>
        )}

        <SoftwareChips label="Software you’ll learn" size="sm" className="mt-7" />

        <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-9">
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-[12.5px] text-mist">
            <span className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-gold" /> In-studio training
            </span>
            {course.duration && (
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-gold" /> {course.duration}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/courses/${course.slug}`}
              className="inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-[14px] text-mist transition-colors hover:text-gold"
              aria-label={`${course.title} — course details`}
            >
              Details <ArrowUpRight className="h-4 w-4" />
            </Link>
            <EnquireButton course={course.slug} source={`course-${course.slug}`} size="md" />
          </div>
        </div>
      </div>
    </article>
  );
}

export function CoursesSection({ courses }: { courses: CourseDTO[] }) {
  return (
    <section id="courses" aria-labelledby="courses-title" className="relative py-16 sm:py-32">
      <div className="container-x">
        <SectionHeading
          index="01"
          eyebrow="Our Courses"
          title={
            <span id="courses-title">
              Two paths into <em className="text-gold-soft">professional</em> editing.
            </span>
          }
          description="Hands-on programs built around real footage, real deadlines and the editing workflow used by working professionals."
        />
        {courses.length === 0 ? (
          <EmptyState className="mt-10 sm:mt-14" title="Courses will be announced soon" description="Enquire now to be the first to know about the next batch." />
        ) : (
          <div className="mt-10 grid gap-6 sm:mt-16 lg:grid-cols-2">
            {courses.map((c, i) => (
              <Reveal key={c.slug} delay={i * 0.12} className="h-full">
                <CourseCard course={c} index={i} />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
