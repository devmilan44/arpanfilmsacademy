import { Check } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Field({
  label,
  htmlFor,
  error,
  hint,
  required,
  optional,
  className,
  children,
}: {
  label: ReactNode;
  htmlFor?: string;
  error?: string;
  hint?: ReactNode;
  required?: boolean;
  optional?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={htmlFor} className="flex items-baseline justify-between gap-2 text-[13px] font-medium text-paper/90">
        <span>
          {label}
          {required && <span className="ml-0.5 text-gold">*</span>}
        </span>
        {optional && <span className="font-mono text-[10px] uppercase tracking-widest text-smoke">Optional</span>}
      </label>
      {children}
      {error ? (
        <p role="alert" className="text-[12.5px] text-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[12.5px] text-smoke">{hint}</p>
      ) : null}
    </div>
  );
}

export function Input({ className, invalid, ...rest }: ComponentProps<"input"> & { invalid?: boolean }) {
  return <input className={cn("field h-12", invalid && "field-error", className)} aria-invalid={invalid || undefined} {...rest} />;
}

export function Textarea({ className, invalid, ...rest }: ComponentProps<"textarea"> & { invalid?: boolean }) {
  return (
    <textarea
      className={cn("field min-h-28 resize-y leading-relaxed", invalid && "field-error", className)}
      aria-invalid={invalid || undefined}
      {...rest}
    />
  );
}

export function Checkbox({
  className,
  label,
  invalid,
  ...rest
}: Omit<ComponentProps<"input">, "type"> & { label: ReactNode; invalid?: boolean }) {
  return (
    <label className={cn("flex cursor-pointer items-start gap-3 text-[13px] leading-relaxed text-mist", className)}>
      <span className="relative mt-0.5 grid h-[18px] w-[18px] shrink-0 place-items-center">
        <input
          type="checkbox"
          className={cn(
            "peer absolute inset-0 m-0 h-full w-full cursor-pointer appearance-none rounded-[5px] border bg-coal transition-colors duration-150",
            "checked:border-gold checked:bg-gold hover:border-gold/50",
            invalid ? "border-danger/70" : "border-line-strong",
          )}
          aria-invalid={invalid || undefined}
          {...rest}
        />
        <Check
          aria-hidden
          strokeWidth={3}
          className="pointer-events-none relative h-3 w-3 scale-50 text-ink opacity-0 transition-[opacity,transform] duration-150 peer-checked:scale-100 peer-checked:opacity-100"
        />
      </span>
      <span>{label}</span>
    </label>
  );
}
