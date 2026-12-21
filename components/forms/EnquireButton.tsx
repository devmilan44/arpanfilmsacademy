"use client";
import { ArrowRight } from "lucide-react";
import type { ComponentProps } from "react";
import { Button } from "@/components/ui/Button";
import { useInquiry } from "./InquiryProvider";

export function EnquireButton({
  course,
  source,
  children = "Enquire Now",
  arrow = true,
  ...rest
}: Omit<ComponentProps<typeof Button>, "onClick"> & { course?: string; source?: string; arrow?: boolean }) {
  const { open } = useInquiry();
  return (
    <Button onClick={() => open({ course, source })} {...rest}>
      {children}
      {arrow && <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-0.5" />}
    </Button>
  );
}
