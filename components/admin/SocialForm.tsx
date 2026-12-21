"use client";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { FacebookIcon, InstagramIcon, WhatsAppIcon, YoutubeIcon } from "@/components/icons/Brand";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { saveSocial } from "@/lib/actions/settings";
import type { SiteSettings } from "@/types";
import { useAdminAction } from "./useAdminAction";

export function SocialForm({ settings }: { settings: SiteSettings }) {
  const [v, setV] = useState({
    instagram: settings.instagram,
    youtube: settings.youtube,
    facebook: settings.facebook,
    // Not set yet? Start from the academy's mobile number (Settings → Contact).
    whatsapp: settings.whatsapp || settings.phone,
    otherLinks: settings.otherLinks,
  });
  const { run, pending, fieldErrors } = useAdminAction();

  const rows = [
    { key: "instagram", label: "Instagram URL", icon: InstagramIcon, placeholder: "https://www.instagram.com/yourhandle" },
    { key: "youtube", label: "YouTube URL", icon: YoutubeIcon, placeholder: "https://www.youtube.com/@yourchannel" },
    { key: "facebook", label: "Facebook URL", icon: FacebookIcon, placeholder: "https://www.facebook.com/yourpage" },
  ] as const;

  return (
    <form
      className="card max-w-2xl space-y-6 p-6 sm:p-8"
      onSubmit={(e) => {
        e.preventDefault();
        void run(() => saveSocial(v));
      }}
    >
      {rows.map(({ key, label, icon: Icon, placeholder }) => (
        <Field key={key} label={<span className="inline-flex items-center gap-2"><Icon className="h-4 w-4 text-gold" /> {label}</span>} htmlFor={`so-${key}`} error={fieldErrors[key]} optional>
          <Input id={`so-${key}`} type="url" placeholder={placeholder} value={v[key]} onChange={(e) => setV((s) => ({ ...s, [key]: e.target.value }))} />
        </Field>
      ))}
      <Field
        label={<span className="inline-flex items-center gap-2"><WhatsAppIcon className="h-4 w-4 text-gold" /> WhatsApp number</span>}
        htmlFor="so-wa"
        error={fieldErrors.whatsapp}
        hint={
          !settings.whatsapp && settings.phone
            ? "Filled in from your mobile number. Change it if WhatsApp uses a different number, then save."
            : "Used for WhatsApp buttons and click-to-chat. Include the country code, e.g. +91 98765 43210."
        }
      >
        <div className="flex gap-2">
          <Input id="so-wa" type="tel" className="flex-1" value={v.whatsapp} onChange={(e) => setV((s) => ({ ...s, whatsapp: e.target.value }))} />
          {settings.phone && v.whatsapp.replace(/\D/g, "").slice(-10) !== settings.phone.replace(/\D/g, "").slice(-10) && (
            <Button type="button" variant="outline" size="sm" className="h-12 shrink-0" onClick={() => setV((s) => ({ ...s, whatsapp: settings.phone }))}>
              Use mobile number
            </Button>
          )}
        </div>
      </Field>

      <div>
        <p className="mb-3 text-[13px] font-medium text-paper/90">Other links</p>
        <div className="space-y-2">
          {v.otherLinks.map((l, i) => (
            <div key={i} className="flex gap-2">
              <Input aria-label="Label" placeholder="Label" className="w-36" value={l.label} onChange={(e) => setV((s) => ({ ...s, otherLinks: s.otherLinks.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) }))} />
              <Input aria-label="URL" placeholder="https://…" type="url" value={l.url} onChange={(e) => setV((s) => ({ ...s, otherLinks: s.otherLinks.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)) }))} />
              <button type="button" onClick={() => setV((s) => ({ ...s, otherLinks: s.otherLinks.filter((_, j) => j !== i) }))} className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-mist hover:bg-danger/10 hover:text-danger" aria-label="Remove link">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
        {v.otherLinks.length < 8 && (
          <Button type="button" variant="ghost" size="sm" className="mt-2" icon={<Plus className="h-4 w-4" />} onClick={() => setV((s) => ({ ...s, otherLinks: [...s.otherLinks, { label: "", url: "" }] }))}>
            Add link
          </Button>
        )}
        {Object.keys(fieldErrors).some((k) => k.startsWith("otherLinks")) && <p className="mt-2 text-[12.5px] text-danger">Each extra link needs a label and a valid URL.</p>}
      </div>

      <div className="flex justify-end">
        <Button type="submit" loading={pending}>Save social links</Button>
      </div>
    </form>
  );
}
