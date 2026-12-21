import { ArrowUpRight, Clock, Mail, MapPin, Navigation, Phone } from "lucide-react";
import type { ComponentType, ReactNode } from "react";
import { EnquireButton } from "@/components/forms/EnquireButton";
import { FacebookIcon, InstagramIcon, WhatsAppIcon, YoutubeIcon } from "@/components/icons/Brand";
import { buttonClass } from "@/components/ui/Button";
import { formatMobile, waLink } from "@/lib/phone";
import { Reveal } from "./Reveal";

type Contact = {
  phone: string;
  email: string;
  whatsapp: string;
  address: string;
  mapUrl: string;
  instagram: string;
  youtube?: string;
  facebook?: string;
};

/** Keyless Google Maps embed for an address (no API key needed). */
function mapEmbedUrl(address: string) {
  return `https://www.google.com/maps?q=${encodeURIComponent(address)}&z=15&output=embed`;
}

function directionsUrl(address: string, mapUrl: string) {
  return mapUrl || `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;
}

export function FinalCTA({ academyName, contact }: { academyName: string; contact: Contact }) {
  const { phone, email, whatsapp, address, mapUrl, instagram, youtube = "", facebook = "" } = contact;
  const ytHandle = youtube.match(/youtube\.com\/(@[A-Za-z0-9_.-]{1,60})/i)?.[1];
  const fbPage = facebook.match(/facebook\.com\/(?!profile\.php|people\/|share\/)([A-Za-z0-9.]{3,60})/i)?.[1];
  const handle = instagram.match(/instagram\.com\/([A-Za-z0-9_.]{1,30})/i)?.[1];
  const hasContact = Boolean(phone || email || whatsapp || address || instagram || youtube || facebook);

  return (
    <section
      // Header "Contact" lands on the contact panel; without contact details, on this section.
      id={hasContact ? "visit" : "contact"}
      aria-labelledby="cta-title" className="grain relative isolate overflow-clip py-20 sm:py-36">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(55%_45%_at_50%_30%,rgb(201_169_110/0.16),transparent_70%)]" />
      <div className="absolute inset-x-0 top-0 -z-10 h-10 bg-gradient-to-b from-ink to-transparent" />

      <div className="container-x">
        <Reveal className="text-center">
          <p className="eyebrow">Admissions open</p>
          <h2 id="cta-title" className="display mx-auto mt-6 max-w-4xl text-balance text-[2.8rem] sm:text-6xl lg:text-[5rem]">
            Your journey into professional video editing <em className="text-gold-soft">starts here.</em>
          </h2>
          <p className="mx-auto mt-7 max-w-xl text-pretty text-[17px] leading-relaxed text-mist">
            Join {academyName} and turn your creative passion into professional editing skills.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <EnquireButton size="lg" source="final-cta" />
            {whatsapp && (
              <a
                href={waLink(whatsapp, `Hello ${academyName}, I'd like to know more about your editing courses.`)}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClass("outline", "lg")}
              >
                <WhatsAppIcon className="h-4 w-4 text-[#25D366]" /> Chat on WhatsApp
              </a>
            )}
          </div>
        </Reveal>

        {hasContact && (
          // The anchor sits on a static wrapper: the Reveal below slides in, which would
          // otherwise make the browser measure the panel 24px too low.
          <div id="contact" className="mt-14 sm:mt-20">
          <Reveal delay={0.1}>
            <div className="mx-auto grid max-w-6xl grid-cols-1 overflow-hidden rounded-[2rem] border border-line-strong bg-panel/70 shadow-[0_40px_120px_-50px_rgb(0_0_0/0.9)] backdrop-blur-xl lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
              {/* Map */}
              {address ? (
                <div className="relative isolate min-h-[340px] overflow-hidden lg:min-h-[460px]">
                  <iframe
                    src={mapEmbedUrl(address)}
                    title={`Map showing ${academyName}`}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    // Dark, warm-toned map that matches the site palette. Shifted up 200px to tuck
                    // Google's place card ("Open in Maps") out of view — it is ~150px tall and grows
                    // with long place names. Attribution at the bottom stays visible, and the pin
                    // is lifted above our address card. The 72px left bleed hides the satellite-view thumbnail.
                    className="absolute -left-[72px] -top-[200px] h-[calc(100%+200px)] w-[calc(100%+72px)] border-0 [filter:grayscale(1)_invert(0.92)_sepia(0.35)_hue-rotate(-12deg)_contrast(0.92)_brightness(0.95)]"
                  />
                  <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_80px_rgb(10_10_11/0.75)]" />
                  {/* Address card floating on the map */}
                  <div className="absolute inset-x-4 bottom-4 flex flex-col gap-3 rounded-2xl border border-line-strong bg-ink/85 p-4 backdrop-blur-md sm:inset-x-6 sm:bottom-6 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="relative mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gold text-ink">
                        <MapPin className="h-[18px] w-[18px]" />
                        <span className="absolute inset-0 animate-ping rounded-full bg-gold/40 motion-reduce:hidden" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-gold">Visit our studio</p>
                        <p className="mt-1 line-clamp-2 whitespace-pre-line text-[14px] leading-snug text-paper">{address}</p>
                      </div>
                    </div>
                    <a
                      href={directionsUrl(address, mapUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonClass("primary", "sm", "shrink-0")}
                    >
                      <Navigation className="h-3.5 w-3.5" /> Get directions
                    </a>
                  </div>
                </div>
              ) : (
                <div className="relative grid min-h-[260px] place-items-center bg-[radial-gradient(70%_60%_at_50%_40%,rgb(201_169_110/0.12),transparent_70%)] p-10 text-center">
                  <div>
                    <p className="eyebrow">Get in touch</p>
                    <p className="display mt-4 text-4xl">
                      We’d love to <em className="text-gold-soft">hear from you.</em>
                    </p>
                  </div>
                </div>
              )}

              {/* Contact details */}
              <div className="flex min-w-0 flex-col p-5 sm:p-9">
                <p className="eyebrow">Contact</p>
                <h3 className="display mt-3 text-[2.1rem] leading-tight sm:text-[2.5rem]">
                  Talk to <em className="text-gold-soft">our team</em>
                </h3>
                <p className="mt-3 text-[14.5px] leading-relaxed text-mist">
                  Questions about batches, fees or timings? Reach out — we usually reply within a few hours.
                </p>

                <ul className="mt-7 space-y-2.5">
                  {phone && (
                    <ContactRow href={`tel:${phone.replace(/\s+/g, "")}`} icon={Phone} label="Call us" value={formatMobile(phone)} />
                  )}
                  {whatsapp && (
                    <ContactRow
                      href={waLink(whatsapp, `Hello ${academyName}, I'd like to know more about your editing courses.`)}
                      external
                      icon={WhatsAppIcon}
                      iconClass="text-[#25D366]"
                      label="WhatsApp"
                      value={formatMobile(whatsapp)}
                    />
                  )}
                  {email && <ContactRow href={`mailto:${email}`} icon={Mail} label="Email" value={email} />}
                  {instagram && (
                    <ContactRow href={instagram} external icon={InstagramIcon} label="Instagram" value={handle ? `@${handle}` : "Follow us"} />
                  )}
                  {youtube && (
                    <ContactRow href={youtube} external icon={YoutubeIcon} iconClass="text-[#FF0000]" label="YouTube" value={ytHandle ?? "Watch our work"} />
                  )}
                  {facebook && (
                    <ContactRow href={facebook} external icon={FacebookIcon} iconClass="text-[#1877F2]" label="Facebook" value={fbPage ? `/${fbPage}` : "Follow us"} />
                  )}
                  {address && !phone && !whatsapp && !email && !instagram && !youtube && !facebook && (
                    <ContactRow href={directionsUrl(address, mapUrl)} external icon={MapPin} label="Studio" value={address} />
                  )}
                </ul>

                <p className="mt-auto flex items-center gap-2 pt-7 text-[12.5px] text-smoke">
                  <Clock className="h-3.5 w-3.5 text-gold" /> Visits by appointment — message us to book a studio tour.
                </p>
              </div>
            </div>
          </Reveal>
          </div>
        )}
      </div>
    </section>
  );
}

function ContactRow({
  href,
  icon: Icon,
  iconClass,
  label,
  value,
  external,
}: {
  href: string;
  icon: ComponentType<{ className?: string }>;
  iconClass?: string;
  label: string;
  value: ReactNode;
  external?: boolean;
}) {
  return (
    <li>
      <a
        href={href}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className="group flex items-center gap-3 rounded-2xl border border-line bg-white/[0.02] px-3.5 py-3.5 sm:gap-4 sm:px-4 transition-colors duration-300 hover:border-gold/35 hover:bg-white/[0.04]"
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-gold/25 sm:h-11 sm:w-11 bg-gold/10 text-gold transition-colors duration-300 group-hover:bg-gold group-hover:text-ink">
          <Icon className={`h-[18px] w-[18px] ${iconClass ?? ""} group-hover:text-ink`} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-mono text-[10px] uppercase tracking-[0.22em] text-smoke">{label}</span>
          <span className="mt-0.5 block text-[15px] text-paper [overflow-wrap:anywhere]">{value}</span>
        </span>
        <ArrowUpRight className="h-4 w-4 shrink-0 text-smoke max-[359px]:hidden transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-gold" />
      </a>
    </li>
  );
}
