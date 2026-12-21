import { Hero } from "@/components/home/Hero";
import { CoursesSection } from "@/components/home/CoursesSection";
import { AcademyReelsSection } from "@/components/home/AcademyReelsSection";
import { TestimonialsSection } from "@/components/home/TestimonialsSection";
import { WhyChooseSection } from "@/components/home/WhyChooseSection";
import { FinalCTA } from "@/components/home/FinalCTA";
import { getActiveCourses, getActiveReels, getPublishedReviews, getSiteSettings } from "@/lib/data/public";
import type { Metadata } from "next";
import { courseNode, jsonLd, organizationNode, videoNodes, websiteNode } from "@/lib/structured-data";

// Title, description and share tags come from the root layout (built from the admin settings).
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const [settings, courses, reels, reviews] = await Promise.all([
    getSiteSettings(),
    getActiveCourses(),
    getActiveReels(),
    getPublishedReviews(),
  ]);

  const ld = jsonLd([
    organizationNode(settings),
    websiteNode(settings),
    ...courses.map((c) => courseNode(c, settings)),
    ...videoNodes(reels, settings),
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: ld }}
      />
      <Hero settings={settings} courses={courses} />
      <CoursesSection courses={courses} />

      <AcademyReelsSection reels={reels} instagram={settings.instagram} academyName={settings.academyName} logoUrl={settings.logoUrl} />

      <TestimonialsSection reviews={reviews} />
      <WhyChooseSection academyName={settings.academyName} />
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
