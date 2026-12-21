import Link from "next/link";
import { ArrowDownRight, Play } from "lucide-react";
import { EnquireButton } from "@/components/forms/EnquireButton";
import { buttonClass } from "@/components/ui/Button";
import type { CourseDTO, SiteSettings } from "@/types";
import { HeroTimeline } from "./HeroTimeline";
import { HeroIntro } from "./HeroIntro";
import { HairlineLabel, SoftwareChips } from "./SoftwareChips";

const VIDEO_RE = /\.(mp4|webm|mov|m4v)(\?|$)/i;

/**
 * Italicise the last two words of the headline for a cinematic rhythm, and
 * split it into two lines on desktop: "Turn Your Creativity" / "Into Cinematic Stories."
 */
function splitHeading(text: string) {
  const words = text.trim().split(/\s+/);
  if (words.length < 4) return { line1: text, line2: "", accent: "" };
  return {
    line1: words.slice(0, -3).join(" "),
    line2: words.at(-3) ?? "",
    accent: words.slice(-2).join(" "),
  };
}

export function Hero({ settings, courses }: { settings: SiteSettings; courses: CourseDTO[] }) {
  const { line1, line2, accent } = splitHeading(settings.heroHeading);
  const media = settings.heroMediaUrl;

  return (
    <section aria-label="Introduction" className="grain relative isolate flex min-h-[100svh] flex-col overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 -z-10">
        {media ? (
          VIDEO_RE.test(media) ? (
            <video
              className="h-full w-full object-cover opacity-45"
              src={media}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              aria-hidden
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- admin-provided hero media of unknown host
            <img src={media} alt="" className="h-full w-full object-cover opacity-45" fetchPriority="high" />
          )
        ) : null}
        <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_78%_42%,rgb(201_169_110/0.13),transparent_70%),radial-gradient(50%_50%_at_10%_100%,rgb(201_169_110/0.06),transparent_70%)]" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/70 via-ink/30 to-ink" />
      </div>
      {/* Letterbox bars */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[72px] bg-ink" />

      <div className="container-x relative flex flex-1 flex-col justify-center pb-14 pt-28 sm:pb-20 sm:pt-32 lg:pt-36">
        <div className="grid items-center gap-12 sm:gap-14 lg:grid-cols-[1.15fr_0.85fr]">
          <HeroIntro>
            <p className="eyebrow flex items-center gap-3 max-sm:gap-2.5 max-sm:text-[10px] max-sm:tracking-[0.16em]">
              <span className="inline-flex items-center gap-1.5 text-danger">
                <span className="h-1.5 w-1.5 animate-rec rounded-full bg-danger" /> REC
              </span>
              <span className="h-px w-8 shrink-0 bg-gold/50 max-sm:w-4" />
              {settings.heroEyebrow}
            </p>
            {/* Desktop: exactly two lines, sized to fit the column (font ≈ width / 9.7). */}
            <h1 className="display mt-7 text-balance text-[3.1rem] sm:text-7xl lg:text-[min(5vw,4rem)] lg:leading-[1.05]">
              <span className="lg:block lg:whitespace-nowrap">{line1}</span>{" "}
              <span className="lg:block lg:whitespace-nowrap">
                {line2} {accent && <em className="text-gold-soft">{accent}</em>}
              </span>
            </h1>
            <p className="mt-7 max-w-xl text-pretty text-[17px] leading-relaxed text-mist">{settings.heroDescription}</p>

            <div className="mt-9 grid grid-cols-1 gap-3 sm:mt-10 sm:flex sm:flex-wrap sm:items-center">
              <EnquireButton size="lg" source="hero" className="w-full sm:w-auto" />
              <Link href="/#reels" className={buttonClass("outline", "lg", "w-full sm:w-auto")}>
                <Play className="h-4 w-4 fill-current" /> Watch Our Reels
              </Link>
            </div>

            <SoftwareChips className="mt-10 max-w-xl" />

            <HairlineLabel className="mt-8 max-w-xl">Choose your course</HairlineLabel>
            <ul className="mt-3.5 grid max-w-xl gap-2.5 sm:grid-cols-2 sm:gap-3">
              {courses.slice(0, 2).map((c, i) => (
                <li key={c.slug}>
                  <Link
                    href={`/courses/${c.slug}`}
                    className="group flex items-center justify-between gap-3 rounded-2xl border border-line bg-white/[0.025] px-4 py-3.5 backdrop-blur transition hover:border-gold/40 hover:bg-white/[0.04]"
                  >
                    <span className="flex items-center gap-3">
                      <span className="font-mono text-[11px] text-gold">0{i + 1}</span>
                      <span className="text-[14px] font-medium text-paper">{c.title}</span>
                    </span>
                    <ArrowDownRight className="h-4 w-4 text-mist transition group-hover:text-gold" />
                  </Link>
                </li>
              ))}
            </ul>
          </HeroIntro>

          <HeroTimeline />
        </div>
      </div>

      {/* Skills marquee */}
      <div className="relative border-y border-line bg-ink/60 py-4 backdrop-blur" aria-hidden>
        <div className="mask-fade-x overflow-hidden">
          <div className="flex w-max animate-marquee gap-10 whitespace-nowrap font-display text-xl text-mist/70 motion-reduce:animate-none">
            {Array.from({ length: 2 }).flatMap((_, k) =>
              [
                "Cinematic Storytelling",
                "Final Cut Pro",
                "Colour Grading",
                "Premiere Pro",
                "Music Sync",
                "Sound Design",
                "Pacing & Rhythm",
                "Transitions",
                "DaVinci Resolve",
                "Documentary Structure",
                "YouTube Retention",
              ].map((w) => (
                <span key={`${k}-${w}`} className="flex items-center gap-10">
                  {w} <span className="text-gold/60">✦</span>
                </span>
              )),
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
