import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function ApertureMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden fill="none">
      <circle cx="16" cy="16" r="14.5" stroke="currentColor" strokeWidth="1.2" />
      {[0, 60, 120, 180, 240, 300].map((r) => (
        <path
          key={r}
          d="M16 1.5 L21.5 13"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
          transform={`rotate(${r} 16 16)`}
        />
      ))}
      <circle cx="16" cy="16" r="4.2" fill="currentColor" opacity="0.9" />
    </svg>
  );
}

export function Logo({
  name,
  logoUrl,
  className,
  href = "/",
}: {
  name: string;
  logoUrl?: string;
  className?: string;
  href?: string;
}) {
  const [first, ...rest] = name.split(" ");
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-3", className)} aria-label={`${name} — home`}>
      {logoUrl ? (
        <Image src={logoUrl} alt={name} width={160} height={44} className="h-10 w-auto object-contain" priority />
      ) : (
        <>
          <ApertureMark className="h-8 w-8 text-gold transition-transform duration-700 ease-[var(--ease-cinema)] group-hover:rotate-60" />
          <span className="flex flex-col leading-none">
            <span className="font-display text-[1.45rem] tracking-[0.04em] text-paper">{first}</span>
            <span className="mt-1 font-mono text-[8.5px] uppercase tracking-[0.42em] text-mist">{rest.join(" ")}</span>
          </span>
        </>
      )}
    </Link>
  );
}
