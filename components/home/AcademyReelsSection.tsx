import { InstagramIcon } from "@/components/icons/Brand";
import { buttonClass } from "@/components/ui/Button";
import type { ReelDTO } from "@/types";
import { ReelsShowcase } from "./ReelsSection";
import { SectionHeading } from "./SectionHeading";

/** "@handle" from an Instagram profile URL, if it looks like one. */
export function instagramHandle(url: string) {
  const m = (url || "").match(/instagram\.com\/([A-Za-z0-9_.]{1,30})\/?(?:\?.*)?$/i);
  return m && !["reel", "reels", "p", "tv"].includes(m[1].toLowerCase()) ? `@${m[1]}` : "";
}

export function AcademyReelsSection({
  reels,
  instagram,
  academyName,
  logoUrl = "",
}: {
  reels: ReelDTO[];
  instagram: string;
  academyName: string;
  logoUrl?: string;
}) {
  const handle = instagramHandle(instagram);
  return (
    <section id="reels" aria-labelledby="reels-title" className="relative overflow-hidden border-y border-line bg-coal py-16 sm:py-32">
      <div className="pointer-events-none absolute -right-40 top-0 h-[520px] w-[520px] rounded-full bg-[radial-gradient(closest-side,rgb(201_169_110/0.08),transparent)]" />
      <div className="container-x relative">
        <SectionHeading
          index="02"
          eyebrow="Academy reels"
          title={
            <span id="reels-title">
              Our Work in <em className="text-gold-soft">Motion</em>
            </span>
          }
          description={`Behind-the-scenes moments, editing breakdowns and cinematic edits straight from ${academyName}. Watch them play right here.`}
          action={
            instagram ? (
              <a href={instagram} target="_blank" rel="noopener noreferrer" className={buttonClass("outline", "md")}>
                <InstagramIcon className="h-4 w-4" /> {handle ? `Follow ${handle}` : "Follow on Instagram"}
              </a>
            ) : undefined
          }
        />
      </div>
      <div className="relative mt-9 sm:mt-12">
        <ReelsShowcase reels={reels} instagram={instagram} handle={handle} academyName={academyName} logoUrl={logoUrl} />
      </div>
    </section>
  );
}
