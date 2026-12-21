import { Suspense } from "react";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo-server";
import { RegistrationForm } from "@/components/forms/RegistrationForm";
import { getActiveCourses, getSiteSettings } from "@/lib/data/public";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSiteSettings();
  return pageMetadata({
    title: "Student Registration",
    description: `Register for a video editing course at ${s.academyName}. Fill in the admission form online in a few minutes.`,
    path: "/register",
  });
}

async function Form({ searchParams }: { searchParams: PageProps<"/register">["searchParams"] }) {
  const [sp, courses, settings] = await Promise.all([searchParams, getActiveCourses(), getSiteSettings()]);
  const course = typeof sp.course === "string" ? sp.course : "";
  return (
    <RegistrationForm
      courses={courses.map((c) => ({ slug: c.slug, title: c.title }))}
      academyName={settings.academyName}
      whatsapp={settings.whatsapp || settings.phone}
      defaultCourse={course}
    />
  );
}

export default function RegisterPage(props: PageProps<"/register">) {
  return (
    <section className="relative pb-24 pt-32 sm:pt-40">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(50%_60%_at_50%_0%,rgb(201_169_110/0.12),transparent)]" />
      <div className="container-x relative max-w-4xl">
        <p className="eyebrow">Admission</p>
        <h1 className="display mt-5 text-balance text-5xl sm:text-6xl">
          Student <em className="text-gold-soft">registration</em>
        </h1>
        <p className="mt-5 max-w-xl leading-relaxed text-mist">
          Fill in the form below to register for your course. Keep your passport-size photo and Aadhaar card (front and back)
          ready. It takes about five minutes.
        </p>
        <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-mist">
          <li>• Photos from your phone are fine</li>
          <li>• Aadhaar copies are stored privately</li>
          <li>• We&apos;ll call you to confirm admission</li>
        </ul>
        <div className="mt-10">
          <Suspense fallback={<div className="card h-[900px] animate-pulse" aria-busy="true" aria-label="Loading form" />}>
            <Form searchParams={props.searchParams} />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
