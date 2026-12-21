"use client";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Secondary card action (Edit, Delete…): a round icon button on phones that
 * gains its text label from the `sm` breakpoint up. Always has an accessible name.
 */
export function CardAction({
  label,
  icon,
  onClick,
  danger,
  disabled,
  href,
}: {
  label: string;
  icon: ReactNode;
  onClick?: () => void;
  danger?: boolean;
  disabled?: boolean;
  href?: string;
}) {
  const cls = cn(
    "inline-flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-line bg-white/[0.02] text-[13px] font-medium text-mist transition-colors duration-200 sm:w-auto sm:px-3.5",
    "hover:border-line-strong hover:bg-white/[0.06] hover:text-paper disabled:pointer-events-none disabled:opacity-50",
    danger && "hover:border-danger/35 hover:bg-danger/10 hover:text-danger",
  );
  const body = (
    <>
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </>
  );
  if (href)
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label} className={cls}>
        {body}
      </a>
    );
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} title={label} className={cls}>
      {body}
    </button>
  );
}
