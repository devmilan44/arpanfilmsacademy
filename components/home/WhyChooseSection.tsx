import { Briefcase, Clapperboard, FolderOpen, Sparkles, Film, UserCheck } from "lucide-react";
import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";

const POINTS = [
  {
    icon: Clapperboard,
    title: "Practical Hands-on Training",
    body: "Learn in person, at a workstation, with a mentor beside you — not through pre-recorded videos.",
  },
  {
    icon: Briefcase,
    title: "Industry-Oriented Learning",
    body: "Workflows, file management and delivery standards used by working wedding and YouTube editors.",
  },
  {
    icon: Film,
    title: "Real-World Editing Projects",
    body: "Practise on real footage — weddings, interviews and documentaries — from your very first week.",
  },
  {
    icon: UserCheck,
    title: "Personal Guidance",
    body: "Small batches and one-to-one feedback on every edit, so you improve faster and with confidence.",
  },
  {
    icon: Sparkles,
    title: "Creative Storytelling",
    body: "Go beyond software buttons: learn pacing, emotion, music and structure — the art of the cut.",
  },
  {
    icon: FolderOpen,
    title: "Portfolio Development",
    body: "Finish with a showreel and portfolio of polished edits you can show to clients and studios.",
  },
];

export function WhyChooseSection({ academyName }: { academyName: string }) {
  return (
    <section id="why-us" aria-labelledby="why-title" className="relative border-y border-line bg-coal py-16 sm:py-32">
      <div className="container-x grid gap-10 sm:gap-14 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <SectionHeading
            index="04"
            eyebrow="Why Choose Us"
            title={
              <span id="why-title">
                Why <em className="text-gold-soft">{academyName}</em>?
              </span>
            }
            description="We train editors the way the industry works — practically, personally and with a deep respect for storytelling."
          />
        </div>
        <ul className="grid gap-px overflow-hidden rounded-[var(--radius-card)] border border-line bg-line sm:grid-cols-2">
          {POINTS.map((p, i) => (
            <Reveal as="li" key={p.title} delay={(i % 2) * 0.08} className="group bg-coal p-7 transition-colors duration-500 hover:bg-panel sm:p-8">
              <div className="flex items-start justify-between">
                <span className="grid h-12 w-12 place-items-center rounded-2xl border border-gold/25 bg-gold/[0.07] text-gold transition-transform duration-500 group-hover:-translate-y-0.5">
                  <p.icon className="h-5 w-5" strokeWidth={1.6} />
                </span>
                <span className="font-mono text-[11px] text-smoke">0{i + 1}</span>
              </div>
              <h3 className="mt-6 text-[17px] font-semibold text-paper">{p.title}</h3>
              <p className="mt-2.5 text-[14px] leading-relaxed text-mist">{p.body}</p>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
