import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Course artwork. Uses the admin-uploaded image when present, otherwise a
 * designed, on-brand visual (no stock photos pretending to be the academy).
 */
export function CourseVisual({
  imageUrl,
  title,
  index,
  className,
  priority,
}: {
  imageUrl?: string;
  title: string;
  index: number;
  className?: string;
  priority?: boolean;
}) {
  if (imageUrl) {
    return (
      <div className={cn("relative overflow-hidden", className)}>
        <Image
          src={imageUrl}
          alt={title}
          fill
          sizes="(min-width: 1024px) 600px, 100vw"
          className="object-cover transition-transform duration-[1.6s] ease-[var(--ease-cinema)] group-hover:scale-[1.04]"
          priority={priority}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-panel via-panel/10 to-transparent" />
      </div>
    );
  }

  const wedding = index % 2 === 0;
  return (
    <div
      className={cn(
        "relative overflow-hidden",
        wedding
          ? "bg-[radial-gradient(90%_90%_at_70%_20%,#3a2f1f,#15120d_60%,#0d0c0a)]"
          : "bg-[radial-gradient(90%_90%_at_30%_20%,#1d2630,#101317_60%,#0b0c0e)]",
        className,
      )}
      aria-hidden
    >
      <div className="absolute inset-0 transition-transform duration-[1.6s] ease-[var(--ease-cinema)] group-hover:scale-[1.04]">
        {wedding ? (
          <svg viewBox="0 0 400 300" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
            <defs>
              <radialGradient id="wglow" cx="0.62" cy="0.38" r="0.5">
                <stop offset="0" stopColor="#e2cfa6" stopOpacity="0.55" />
                <stop offset="1" stopColor="#e2cfa6" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="400" height="300" fill="url(#wglow)" />
            <circle cx="232" cy="128" r="46" fill="none" stroke="#e2cfa6" strokeOpacity="0.7" strokeWidth="1.4" />
            <circle cx="270" cy="128" r="46" fill="none" stroke="#c9a96e" strokeOpacity="0.55" strokeWidth="1.4" />
            {Array.from({ length: 22 }).map((_, i) => (
              <circle
                key={i}
                cx={(i * 53) % 400}
                cy={((i * 97) % 260) + 20}
                r={((i * 7) % 3) + 0.8}
                fill="#e2cfa6"
                opacity={0.12 + ((i * 13) % 10) / 40}
              />
            ))}
          </svg>
        ) : (
          <svg viewBox="0 0 400 300" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
            <rect x="120" y="70" width="160" height="96" rx="14" fill="none" stroke="#f2ede4" strokeOpacity="0.4" strokeWidth="1.4" />
            <path d="M188 100v36l30-18z" fill="#c9a96e" opacity="0.9" />
            <path
              d={`M40 220 ${Array.from({ length: 80 }, (_, k) => `L${40 + k * 4} ${(220 + Math.sin(k * 0.9) * (6 + ((k * 11) % 14))).toFixed(2)}`).join(" ")}`}
              fill="none"
              stroke="#9fc3e6"
              strokeOpacity="0.45"
              strokeWidth="1.2"
            />
            <line x1="40" y1="250" x2="360" y2="250" stroke="#f2ede4" strokeOpacity="0.12" />
            <rect x="40" y="244" width="140" height="12" rx="3" fill="#f2ede4" opacity="0.08" />
            <rect x="184" y="244" width="90" height="12" rx="3" fill="#c9a96e" opacity="0.25" />
          </svg>
        )}
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-panel via-transparent to-transparent" />
    </div>
  );
}
