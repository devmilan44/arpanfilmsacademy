"use client";
import { useEffect, useRef, useState } from "react";
import { Quote } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { RichText } from "@/components/ui/RichText";
import { cn } from "@/lib/utils";

/**
 * A review's text, clamped to a few lines. When it doesn't fit, a "Read more"
 * button opens the full review in a popup (expanding inline would stretch every
 * card in the carousel).
 */
export function ReviewText({
  text,
  name,
  courseTitle,
  className,
  buttonClassName,
}: {
  text: string;
  name: string;
  courseTitle: string;
  /** Must include a line-clamp class. */
  className: string;
  buttonClassName?: string;
}) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [overflows, setOverflows] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setOverflows(el.scrollHeight > el.clientHeight + 1);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [text]);

  return (
    <>
      <p ref={ref} className={className}>
        “<RichText text={text} />”
      </p>
      {overflows && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={cn(
            "mt-2 self-start text-[13px] font-medium text-gold underline-offset-4 hover:text-gold-soft hover:underline",
            buttonClassName,
          )}
        >
          Read more
        </button>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title={name} description={courseTitle} size="md">
        <div className="px-6 pb-7 pt-5 sm:px-8 sm:pb-9">
          <Quote className="h-7 w-7 text-gold/50" />
          <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-paper/90">
            <RichText text={text} />
          </p>
        </div>
      </Modal>
    </>
  );
}
