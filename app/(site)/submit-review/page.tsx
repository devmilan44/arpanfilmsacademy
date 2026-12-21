import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo-server";
import { ReviewSubmitForm } from "@/components/forms/ReviewSubmitForm";
import { getActiveCourses, getSiteSettings } from "@/lib/data/public";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSiteSettings();
  return pageMetadata({
    title: "Share Your Student Review",
    description: `Completed your training at ${s.academyName}? Share your experience and video testimonial.`,
    path: "/submit-review",
    // A form for students (shared by link) — not useful as a search result.
    noindex: true,
  });
}

export default async function SubmitReviewPage() {
  const [courses, settings] = await Promise.all([getActiveCourses(), getSiteSettings()]);
  return (
    <section className="relative pb-24 pt-32 sm:pt-40">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(50%_60%_at_50%_0%,rgb(201_169_110/0.12),transparent)]" />
      <div className="container-x relative max-w-3xl">
        <p className="eyebrow">Student review</p>
        <h1 className="display mt-5 text-balance text-5xl sm:text-6xl">
          Share your <em className="text-gold-soft">story</em> with us.
        </h1>
        <p className="mt-5 max-w-xl leading-relaxed text-mist">
          Completed your training at {settings.academyName}? Tell future students about your journey. It takes about three
          minutes — no account needed.
        </p>
        <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-mist">
          <li>• Video up to 2 minutes</li>
          <li>• Recorded on your phone is perfect</li>
          <li>• Published after approval</li>
        </ul>
        <div className="mt-10">
          <ReviewSubmitForm courses={courses.map((c) => ({ slug: c.slug, title: c.title }))} academyName={settings.academyName} />
        </div>
      </div>
    </section>
  );
}
