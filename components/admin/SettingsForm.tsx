"use client";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { Switch } from "@/components/ui/Switch";
import { saveSettings } from "@/lib/actions/settings";
import { homeDescription, homeTitle } from "@/lib/seo";
import type { SiteSettings } from "@/types";
import { ImageField } from "./ImageField";
import { useAdminAction } from "./useAdminAction";

function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="card grid gap-6 p-6 sm:p-8 lg:grid-cols-[220px_1fr]">
      <div>
        <h2 className="text-[15px] font-semibold text-paper">{title}</h2>
        <p className="mt-1 text-[13px] text-mist">{description}</p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">{children}</div>
    </section>
  );
}

export function SettingsForm({ settings }: { settings: SiteSettings }) {
  const [v, setV] = useState({
    academyName: settings.academyName,
    tagline: settings.tagline,
    logoUrl: settings.logoUrl,
    logoPublicId: settings.logoPublicId,
    heroEyebrow: settings.heroEyebrow,
    heroHeading: settings.heroHeading,
    heroDescription: settings.heroDescription,
    heroMediaUrl: settings.heroMediaUrl,
    phone: settings.phone,
    email: settings.email,
    address: settings.address,
    mapUrl: settings.mapUrl,
    footerDescription: settings.footerDescription,
    seoTitle: settings.seoTitle,
    seoDescription: settings.seoDescription,
    city: settings.city,
    googleVerification: settings.googleVerification,
    popupEnabled: settings.popupEnabled,
    popupDelaySeconds: settings.popupDelaySeconds,
  });
  const [uploading, setUploading] = useState(false);
  const { run, pending, fieldErrors: fe } = useAdminAction();
  const set = <K extends keyof typeof v>(k: K, val: (typeof v)[K]) => setV((s) => ({ ...s, [k]: val }));

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        void run(() => saveSettings(v));
      }}
    >
      <Section title="Brand" description="Academy name and logo shown in the header and footer.">
        <Field label="Academy name" htmlFor="st-name" required error={fe.academyName}>
          <Input id="st-name" value={v.academyName} onChange={(e) => set("academyName", e.target.value)} />
        </Field>
        <Field label="Tagline" htmlFor="st-tag" optional>
          <Input id="st-tag" value={v.tagline} onChange={(e) => set("tagline", e.target.value)} />
        </Field>
        <Field label="Logo" optional className="sm:col-span-2" hint="Transparent PNG works best. Leave empty to use the built-in wordmark.">
          <ImageField label="Upload logo" url={v.logoUrl} publicId={v.logoPublicId} onChange={(x) => setV((s) => ({ ...s, logoUrl: x.url, logoPublicId: x.publicId }))} onBusyChange={setUploading} />
        </Field>
      </Section>

      <Section title="Homepage hero" description="The first thing visitors see.">
        <Field label="Small label above heading" htmlFor="st-eyebrow" optional className="sm:col-span-2">
          <Input id="st-eyebrow" value={v.heroEyebrow} onChange={(e) => set("heroEyebrow", e.target.value)} />
        </Field>
        <Field label="Hero heading" htmlFor="st-h" required error={fe.heroHeading} className="sm:col-span-2" hint="The last two words are shown in gold italics.">
          <Input id="st-h" value={v.heroHeading} onChange={(e) => set("heroHeading", e.target.value)} maxLength={140} />
        </Field>
        <Field label="Hero description" htmlFor="st-hd" className="sm:col-span-2">
          <Textarea id="st-hd" rows={3} value={v.heroDescription} onChange={(e) => set("heroDescription", e.target.value)} maxLength={400} />
        </Field>
        <Field label="Background video or image URL" htmlFor="st-media" optional error={fe.heroMediaUrl} className="sm:col-span-2" hint="Optional. A short, muted MP4 (under 10 MB) looks great — e.g. a Cloudinary video URL.">
          <Input id="st-media" type="url" value={v.heroMediaUrl} onChange={(e) => set("heroMediaUrl", e.target.value)} />
        </Field>
      </Section>

      <Section title="Contact & location" description="Shown in the footer and structured data for Google.">
        <Field label="Phone" htmlFor="st-phone" optional error={fe.phone}>
          <Input id="st-phone" type="tel" value={v.phone} onChange={(e) => set("phone", e.target.value)} />
        </Field>
        <Field label="Email" htmlFor="st-email" optional error={fe.email}>
          <Input id="st-email" type="email" value={v.email} onChange={(e) => set("email", e.target.value)} />
        </Field>
        <Field label="Address" htmlFor="st-addr" optional className="sm:col-span-2">
          <Textarea id="st-addr" rows={3} value={v.address} onChange={(e) => set("address", e.target.value)} maxLength={400} />
        </Field>
        <Field label="Google Maps link" htmlFor="st-map" optional error={fe.mapUrl} className="sm:col-span-2">
          <Input id="st-map" type="url" value={v.mapUrl} onChange={(e) => set("mapUrl", e.target.value)} />
        </Field>
      </Section>

      <Section title="Search engines (SEO)" description="How the site appears on Google. Leave the title and description empty to use smart defaults.">
        <Field label="City" htmlFor="st-city" optional hint="Helps local searches like “video editing course in Surat”.">
          <Input id="st-city" value={v.city} onChange={(e) => set("city", e.target.value)} maxLength={60} placeholder="e.g. Surat" />
        </Field>
        <Field
          label="Google Search Console code"
          htmlFor="st-gsc"
          optional
          hint="Paste the HTML-tag verification code (or the whole <meta> tag) from Search Console."
        >
          <Input id="st-gsc" value={v.googleVerification} onChange={(e) => set("googleVerification", e.target.value)} maxLength={400} placeholder="google-site-verification code" />
        </Field>
        <Field label="Search title" htmlFor="st-seot" optional className="sm:col-span-2" error={fe.seoTitle} hint={`${(v.seoTitle || homeTitle(v)).length}/60 characters recommended`}>
          <Input id="st-seot" value={v.seoTitle} onChange={(e) => set("seoTitle", e.target.value)} maxLength={70} placeholder={homeTitle({ ...v, seoTitle: "" })} />
        </Field>
        <Field label="Search description" htmlFor="st-seod" optional className="sm:col-span-2" error={fe.seoDescription} hint={`${(v.seoDescription || homeDescription(v)).length}/160 characters recommended`}>
          <Textarea id="st-seod" rows={3} value={v.seoDescription} onChange={(e) => set("seoDescription", e.target.value)} maxLength={170} placeholder={homeDescription({ ...v, seoDescription: "" })} />
        </Field>
        <div className="sm:col-span-2">
          <p className="mb-2 font-mono text-[10.5px] uppercase tracking-[0.2em] text-smoke">Google preview</p>
          <div className="rounded-xl bg-white p-4 font-[arial,sans-serif]">
            <p className="truncate text-[12px] text-[#4d5156]">{(process.env.NEXT_PUBLIC_SITE_URL || "").replace(/^https?:\/\//, "") || "your-domain.com"}</p>
            <p className="mt-0.5 line-clamp-1 text-[18px] leading-snug text-[#1a0dab]">{homeTitle(v)}</p>
            <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-[#4d5156]">{homeDescription(v)}</p>
          </div>
        </div>
      </Section>

      <Section title="Footer & popup" description="Footer text and the first-visit inquiry popup.">
        <Field label="Footer description" htmlFor="st-foot" className="sm:col-span-2">
          <Textarea id="st-foot" rows={3} value={v.footerDescription} onChange={(e) => set("footerDescription", e.target.value)} maxLength={400} />
        </Field>
        <Field label="Inquiry popup">
          <div className="flex h-12 items-center justify-between gap-3 rounded-xl border border-line px-4">
            <span className="text-sm text-paper">Show to first-time visitors</span>
            <Switch checked={v.popupEnabled} onChange={(x) => set("popupEnabled", x)} label="Inquiry popup" />
          </div>
        </Field>
        <Field label="Popup delay (seconds)" htmlFor="st-delay" error={fe.popupDelaySeconds}>
          <Input id="st-delay" type="number" min={0} max={120} value={v.popupDelaySeconds} onChange={(e) => set("popupDelaySeconds", Number(e.target.value))} />
        </Field>
      </Section>

      <div className="sticky bottom-4 z-10 flex justify-end">
        <Button type="submit" size="lg" loading={pending} disabled={uploading} className="shadow-2xl">
          Save settings
        </Button>
      </div>
    </form>
  );
}
