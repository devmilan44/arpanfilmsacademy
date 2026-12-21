import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-[var(--radius-card)] border border-dashed border-line-strong px-6 py-14 text-center",
        className,
      )}
    >
      {icon && <div className="mb-4 grid h-12 w-12 place-items-center rounded-full bg-gold/10 text-gold">{icon}</div>}
      <h3 className="text-[15px] font-semibold text-paper">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-mist">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
