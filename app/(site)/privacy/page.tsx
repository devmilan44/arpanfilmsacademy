import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo-server";
import { getSiteSettings } from "@/lib/data/public";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSiteSettings();
  return pageMetadata({
    title: "Privacy Policy",
    description: `How ${s.academyName} uses the information you share through inquiries and student reviews.`,
    path: "/privacy",
  });
}

export default async function PrivacyPage() {
  const s = await getSiteSettings();
  return (
    <section className="container-x max-w-3xl pb-24 pt-36 sm:pt-44">
      <p className="eyebrow">Privacy</p>
      <h1 className="display mt-5 text-5xl">How we use your information</h1>
      <div className="mt-10 space-y-8 leading-relaxed text-mist [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-paper">
        <div>
          <h2>Course inquiries</h2>
          <p>
            When you send an inquiry we store your name, mobile number, course of interest, preferred timing and message so
            the {s.academyName} team can contact you by phone or WhatsApp. Inquiry details may be delivered to the
            academy&apos;s WhatsApp Business number through Meta&apos;s WhatsApp Business Platform for faster follow-up. We do
            not sell or share your details with anyone else.
          </p>
        </div>
        <div>
          <h2>Student reviews</h2>
          <p>
            Reviews submitted through our review page — including your name, photo, written feedback and video — are stored
            securely and reviewed by our team. They are published on this website only after approval and only with your
            explicit consent. Your mobile number is never shown publicly. Videos and photos are stored with Cloudinary.
          </p>
        </div>
        <div>
          <h2>Student registration &amp; Aadhaar</h2>
          <p>
            When you register for a course we store the details you fill in the registration form, your photo and a copy of
            your Aadhaar card (front and back). Your Aadhaar card is used only to verify your identity for admission and
            for the academy&apos;s records. Your Aadhaar number is stored encrypted, so it can&apos;t be read even from a copy of our database, and only the
            academy admin can view it. The card images are
            kept in private storage with Cloudinary: they never appear on the website, have no public link and can be
            opened only by the {s.academyName} admin. We never share them with anyone.
          </p>
        </div>
        <div>
          <h2>Removing your data</h2>
          <p>
            You can ask us at any time to update or delete your inquiry, registration (including your Aadhaar copy) or review
            {s.phone || s.email ? " by contacting us" : ""}
            {s.phone ? ` at ${s.phone}` : ""}
            {s.phone && s.email ? " or" : ""}
            {s.email ? ` ${s.email}` : ""}.
          </p>
        </div>
      </div>
    </section>
  );
}
