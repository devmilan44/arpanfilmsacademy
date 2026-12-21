import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Reveal } from "./Reveal";

export function SectionHeading({
  index,
  eyebrow,
  title,
  description,
  align = "left",
  action,
  className,
}: {
  index: string;
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "left" | "center";
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-6",
        align === "center" ? "items-center text-center" : "md:flex-row md:items-end md:justify-between",
        className,
      )}
    >
      <Reveal className={cn("max-w-2xl", align === "center" && "mx-auto")}>
        <p className="eyebrow flex items-center gap-3">
          <span className="text-mist">{index}</span>
          <span className="h-px w-8 bg-gold/50" />
          {eyebrow}
        </p>
        <h2 className="display mt-5 text-balance text-[2.6rem] sm:text-5xl lg:text-[3.6rem]">{title}</h2>
        {description && <p className="mt-5 max-w-xl text-pretty leading-relaxed text-mist">{description}</p>}
      </Reveal>
      {action && <Reveal delay={0.1}>{action}</Reveal>}
    </div>
  );
}
