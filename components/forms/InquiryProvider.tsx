"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Clapperboard } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { markPopupSeen, useFirstVisit } from "@/hooks/useFirstVisit";
import type { CourseOption } from "@/types";
import { InquiryForm } from "./InquiryForm";

type Ctx = { open: (opts?: { course?: string; source?: string }) => void };
const InquiryContext = createContext<Ctx | null>(null);

export function useInquiry() {
  const ctx = useContext(InquiryContext);
  if (!ctx) throw new Error("useInquiry must be used within InquiryProvider");
  return ctx;
}

export function InquiryProvider({
  children,
  courses,
  academyName,
  popupEnabled,
  popupDelaySeconds,
}: {
  children: ReactNode;
  courses: CourseOption[];
  academyName: string;
  popupEnabled: boolean;
  popupDelaySeconds: number;
}) {
  const pathname = usePathname();
  const [state, setState] = useState<{ open: boolean; course?: string; source: string; key: number }>({
    open: false,
    source: "website",
    key: 0,
  });

  // First-visit popup: never on the review submission or legal pages.
  const autoAllowed = popupEnabled && pathname !== "/submit-review" && pathname !== "/privacy";
  const firstVisit = useFirstVisit(autoAllowed, popupDelaySeconds * 1000);
  useEffect(() => {
    if (firstVisit) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- opening a modal in response to a timer
      setState((s) => (s.open ? s : { open: true, source: "first-visit-popup", key: s.key + 1 }));
      markPopupSeen();
    }
  }, [firstVisit]);

  const open = useCallback((opts?: { course?: string; source?: string }) => {
    markPopupSeen();
    setState((s) => ({ open: true, course: opts?.course, source: opts?.source ?? "website", key: s.key + 1 }));
  }, []);
  const close = useCallback(() => setState((s) => ({ ...s, open: false })), []);

  return (
    <InquiryContext value={{ open }}>
      {children}
      <Modal open={state.open} onClose={close} size="lg" className="overflow-hidden">
        <div className="grid md:grid-cols-[0.9fr_1.1fr]">
          <aside className="grain relative hidden overflow-hidden border-r border-line bg-coal p-8 md:flex md:flex-col md:justify-between">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_70%_at_0%_0%,rgb(201_169_110/0.16),transparent_60%)]" />
            <div className="relative">
              <Clapperboard className="h-7 w-7 text-gold" />
              <p className="eyebrow mt-6">Admissions open</p>
              <h2 className="display mt-3 text-[2.6rem] text-paper">
                Begin your <em className="text-gold-soft">editing</em> journey.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-mist">
                Tell us a little about yourself and our team will guide you to the right course, batch and timing.
              </p>
            </div>
            <ul className="relative mt-10 space-y-3 text-[13px] text-mist">
              {["Practical hands-on classes", "Real projects, real footage", "Personal mentor guidance"].map((t) => (
                <li key={t} className="flex items-center gap-3">
                  <span className="h-px w-5 bg-gold/60" /> {t}
                </li>
              ))}
            </ul>
          </aside>
          <div className="p-6 pt-14 sm:p-8 sm:pt-12">
            <p className="eyebrow md:hidden">Admissions open</p>
            <h2 className="mt-2 text-xl font-semibold md:mt-0">Course Inquiry</h2>
            <p className="mb-6 mt-1 text-sm text-mist">We usually respond within a few hours.</p>
            <InquiryForm
              key={state.key}
              courses={courses}
              academyName={academyName}
              defaultCourse={state.course}
              source={state.source}
              onDone={close}
              compact
            />
          </div>
        </div>
      </Modal>
    </InquiryContext>
  );
}
