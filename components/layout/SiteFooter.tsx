import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { FacebookIcon, InstagramIcon, WhatsAppIcon, YoutubeIcon } from "@/components/icons/Brand";
import { formatMobile, waLink } from "@/lib/phone";
import type { CourseDTO, SiteSettings } from "@/types";
import { Logo } from "./Logo";

export function SiteFooter({ settings, courses }: { settings: SiteSettings; courses: CourseDTO[] }) {
  // WhatsApp falls back to the mobile number, like the rest of the site.
  const whatsapp = settings.whatsapp || settings.phone;
  const socials = [
    settings.instagram && { href: settings.instagram, label: "Instagram", icon: InstagramIcon },
    settings.youtube && { href: settings.youtube, label: "YouTube", icon: YoutubeIcon },
    settings.facebook && { href: settings.facebook, label: "Facebook", icon: FacebookIcon },
    whatsapp && { href: waLink(whatsapp), label: "WhatsApp", icon: WhatsAppIcon },
  ].filter(Boolean) as { href: string; label: string; icon: typeof InstagramIcon }[];

  return (
    <footer className="relative border-t border-line bg-coal">
      <div className="container-x grid gap-12 py-16 md:grid-cols-12 md:py-20">
        <div className="md:col-span-4">
          <Logo name={settings.academyName} logoUrl={settings.logoUrl} />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-mist">{settings.footerDescription}</p>
          {socials.length > 0 && (
            <div className="mt-6 flex gap-2.5">
              {socials.map(({ href, label, icon: Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="grid h-10 w-10 place-items-center rounded-full border border-line text-mist transition hover:border-gold/50 hover:text-gold"
                >
                  <Icon className="h-[18px] w-[18px]" />
                </a>
              ))}
            </div>
          )}
        </div>

        <nav aria-label="Footer" className="md:col-span-2">
          <h3 className="eyebrow mb-5">Explore</h3>
          <ul className="space-y-3 text-sm text-mist">
            {[
              ["/#courses", "Courses"],
              ["/#reels", "Our Work"],
              ["/#stories", "Success Stories"],
              ["/#why-us", "Why Choose Us"],
              ["/register", "Student Registration"],
              ["/submit-review", "Submit a Review"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="transition-colors hover:text-paper">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="md:col-span-3">
          <h3 className="eyebrow mb-5">Courses</h3>
          <ul className="space-y-3 text-sm text-mist">
            {courses.map((c) => (
              <li key={c.slug}>
                <Link href={`/courses/${c.slug}`} className="transition-colors hover:text-paper">
                  {c.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {(settings.address || settings.phone || whatsapp || settings.email || settings.otherLinks.length > 0) && (
        <address className="not-italic md:col-span-3">
          <h3 className="eyebrow mb-5">Visit & Contact</h3>
          <ul className="space-y-4 text-sm text-mist">
            {settings.address && (
              <li className="flex gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                {settings.mapUrl ? (
                  <a href={settings.mapUrl} target="_blank" rel="noopener noreferrer" className="whitespace-pre-line hover:text-paper">
                    {settings.address}
                  </a>
                ) : (
                  <span className="whitespace-pre-line">{settings.address}</span>
                )}
              </li>
            )}
            {settings.phone && (
              <li className="flex gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <a href={`tel:${settings.phone}`} className="hover:text-paper">
                  {formatMobile(settings.phone)}
                </a>
              </li>
            )}
            {whatsapp && (
              <li className="flex gap-3">
                <WhatsAppIcon className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <a href={waLink(whatsapp)} target="_blank" rel="noopener noreferrer" className="hover:text-paper">
                  {formatMobile(whatsapp)}
                </a>
              </li>
            )}
            {settings.email && (
              <li className="flex gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <a href={`mailto:${settings.email}`} className="break-all hover:text-paper">
                  {settings.email}
                </a>
              </li>
            )}
            {settings.otherLinks.map((l) => (
              <li key={l.url}>
                <a href={l.url} target="_blank" rel="noopener noreferrer" className="hover:text-paper">
                  {l.label} ↗
                </a>
              </li>
            ))}
          </ul>
        </address>
        )}
      </div>
      <div className="hairline" />
      <div className="container-x flex flex-col items-center justify-between gap-3 py-6 text-[12px] text-smoke sm:flex-row">
        <p>
          © <CopyrightYear /> {settings.academyName}. All rights reserved.
        </p>
        <div className="flex gap-5">
          <Link href="/privacy" className="hover:text-mist">
            Privacy
          </Link>
          <Link href="/submit-review" className="hover:text-mist">
            Student review
          </Link>
        </div>
      </div>
    </footer>
  );
}

async function CopyrightYear() {
  "use cache";
  return <>{new Date().getFullYear()}</>;
}
