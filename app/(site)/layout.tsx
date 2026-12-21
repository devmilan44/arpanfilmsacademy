import { InquiryProvider } from "@/components/forms/InquiryProvider";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { FloatingWhatsApp } from "@/components/layout/FloatingWhatsApp";
import { HashScroll } from "@/components/layout/HashScroll";
import { getActiveCourses, getSiteSettings } from "@/lib/data/public";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const [settings, courses] = await Promise.all([getSiteSettings(), getActiveCourses()]);
  return (
    <InquiryProvider
      courses={courses.map((c) => ({ slug: c.slug, title: c.title }))}
      academyName={settings.academyName}
      popupEnabled={settings.popupEnabled}
      popupDelaySeconds={settings.popupDelaySeconds}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-gold focus:px-4 focus:py-2 focus:text-ink"
      >
        Skip to content
      </a>
      <SiteHeader
        name={settings.academyName}
        logoUrl={settings.logoUrl}
        instagram={settings.instagram}
        youtube={settings.youtube}
        facebook={settings.facebook}
        whatsapp={settings.whatsapp || settings.phone}
      />
      <main id="main">{children}</main>
      <SiteFooter settings={settings} courses={courses} />
      <HashScroll />
      {(settings.whatsapp || settings.phone) && <FloatingWhatsApp phone={settings.whatsapp || settings.phone} academyName={settings.academyName} />}
    </InquiryProvider>
  );
}
