import { EDITING_SOFTWARE } from "@/lib/constants";
import { cn } from "@/lib/utils";

/** "Apple Final Cut Pro" → maker "Apple", product "Final Cut Pro". */
const SOFTWARE_MAKER: Record<string, string> = { "DaVinci Resolve": "Blackmagic" };
function splitSoftware(name: string) {
  if (SOFTWARE_MAKER[name]) return { maker: SOFTWARE_MAKER[name], product: name };
  const [maker, ...rest] = name.split(" ");
  return { maker, product: rest.join(" ") };
}

/** Small mono caption followed by a hairline that runs to the edge. */
export function HairlineLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn("flex items-center gap-3 font-mono text-[10.5px] uppercase tracking-[0.25em] text-smoke max-[379px]:tracking-[0.16em]", className)}>
      <span className="min-w-0">{children}</span> <span className="h-px min-w-6 flex-1 bg-line" />
    </p>
  );
}

/** The editing software taught at the academy, as small labelled chips. */
export function SoftwareChips({
  label = "Learn on industry-standard software",
  size = "md",
  className,
}: {
  label?: string;
  size?: "md" | "sm";
  className?: string;
}) {
  const sm = size === "sm";
  return (
    <div className={className}>
      <HairlineLabel>{label}</HairlineLabel>
      <ul className={cn("flex flex-wrap gap-2", sm ? "mt-3" : "mt-3.5")}>
        {EDITING_SOFTWARE.map((sw) => {
          const { maker, product } = splitSoftware(sw);
          return (
            <li
              key={sw}
              className={cn(
                "flex items-center gap-2.5 rounded-full border border-line bg-white/[0.025] backdrop-blur transition-colors hover:border-gold/40",
                sm ? "py-1.5 pl-2.5 pr-3.5" : "py-2 pl-2.5 pr-4",
              )}
            >
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold shadow-[0_0_8px_rgb(201_169_110/0.8)]" />
              <span className={cn("leading-none", sm ? "text-[12.5px]" : "text-[13px]")}>
                <span className="text-smoke">{maker} </span>
                <span className="font-medium text-paper">{product}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
