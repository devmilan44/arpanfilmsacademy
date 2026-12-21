"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { ArrowRight, CircleCheck, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonClass } from "@/components/ui/Button";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/Field";
import { SelectMenu } from "@/components/ui/SelectMenu";
import { WhatsAppIcon } from "@/components/icons/Brand";
import { DEMO_SLOTS, EDITING_SOFTWARE, TRAINING_TIMES } from "@/lib/constants";
import { isValidMobile } from "@/lib/phone";
import type { CourseOption } from "@/types";
import { Turnstile, captchaRequired } from "./Turnstile";

type Errors = Partial<Record<"name" | "mobile" | "courseSlug" | "consent" | "form", string>>;

export function InquiryForm({
  courses,
  academyName,
  defaultCourse,
  source = "website",
  onDone,
  compact,
}: {
  courses: CourseOption[];
  academyName: string;
  defaultCourse?: string;
  source?: string;
  onDone?: () => void;
  compact?: boolean;
}) {
  const [values, setValues] = useState({
    name: "",
    mobile: "",
    courseSlug: defaultCourse ?? "",
    preferredTime: "",
    demoSlot: "",
    software: "" as string,
    message: "",
    consent: false,
    website: "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [token, setToken] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const [done, setDone] = useState<{ whatsappSent: boolean; whatsappLink: string; duplicate?: boolean } | null>(null);
  const startedAt = useRef(0);
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);
  const inFlight = useRef(false);

  const set = <K extends keyof typeof values>(k: K, v: (typeof values)[K]) => {
    setValues((s) => ({ ...s, [k]: v }));
    if (errors[k as keyof Errors]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  function validate(): Errors {
    const e: Errors = {};
    if (values.name.trim().length < 2) e.name = "Please enter your full name";
    if (!isValidMobile(values.mobile)) e.mobile = "Enter a valid 10-digit mobile number";
    if (!values.courseSlug) e.courseSlug = "Select a course";
    if (!values.consent) e.consent = "Please agree so we can contact you";
    return e;
  }

  async function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    if (inFlight.current) return; // prevents double submissions
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;
    if (captchaRequired && !token) {
      setErrors({ form: "Please complete the quick verification below." });
      return;
    }

    inFlight.current = true;
    setSubmitting(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, source, startedAt: startedAt.current, turnstileToken: token }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        if (data.fieldErrors) setErrors(data.fieldErrors);
        setErrors((x) => ({ ...x, form: data.error || "Something went wrong. Please try again." }));
        if (data.whatsappLink) setDone(null);
        setResetKey((k) => k + 1);
        toast.error(data.error || "Could not send your inquiry");
        return;
      }
      setDone({ whatsappSent: data.whatsappSent, whatsappLink: data.whatsappLink, duplicate: data.duplicate });
      toast.success("Inquiry received", { description: "Our team will contact you shortly." });
    } catch {
      setErrors({ form: "Network error. Please check your connection and try again." });
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center px-2 py-6 text-center"
      >
        <div className="mb-5 grid h-14 w-14 place-items-center rounded-full bg-gold/15 text-gold">
          <CircleCheck className="h-7 w-7" />
        </div>
        <h3 className="display text-3xl">{done.duplicate ? "We already have your inquiry" : "Thank you!"}</h3>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-mist">
          {done.duplicate
            ? "Your earlier inquiry is with our team — we'll be in touch soon."
            : `Your inquiry has reached ${academyName}. Our team will call or WhatsApp you shortly.`}
        </p>
        {done.whatsappLink && (
          <div className="mt-6 flex flex-col items-center gap-2">
            <a href={done.whatsappLink} target="_blank" rel="noopener noreferrer" className={buttonClass("outline", "md")}>
              <WhatsAppIcon className="h-4 w-4 text-[#25D366]" />
              {done.whatsappSent ? "Chat with us on WhatsApp" : "Also send it on WhatsApp"}
            </a>
            {!done.whatsappSent && (
              <p className="max-w-xs text-[12px] text-smoke">
                Opens WhatsApp with your details prefilled — you choose whether to send it.
              </p>
            )}
          </div>
        )}
        {onDone && (
          <button type="button" onClick={onDone} className="mt-6 text-sm text-mist underline-offset-4 hover:text-paper hover:underline">
            Close
          </button>
        )}
      </motion.div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {/* Honeypot — hidden from people, tempting for bots */}
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden>
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" value={values.website} onChange={(e) => set("website", e.target.value)} />
        </label>
      </div>

      <div className={compact ? "grid gap-4" : "grid gap-4 sm:grid-cols-2"}>
        <Field label="Full name" htmlFor={`${source}-name`} error={errors.name} required>
          <Input
            id={`${source}-name`}
            autoComplete="name"
            placeholder="Your name"
            value={values.name}
            onChange={(e) => set("name", e.target.value)}
            invalid={Boolean(errors.name)}
            maxLength={80}
          />
        </Field>
        <Field label="Mobile number" htmlFor={`${source}-mobile`} error={errors.mobile} required>
          <Input
            id={`${source}-mobile`}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="98765 43210"
            value={values.mobile}
            onChange={(e) => set("mobile", e.target.value)}
            invalid={Boolean(errors.mobile)}
            maxLength={18}
          />
        </Field>
      </div>

      <Field label="Interested course" htmlFor={`${source}-course`} error={errors.courseSlug} required>
        <SelectMenu
          id={`${source}-course`}
          value={values.courseSlug}
          onChange={(v) => set("courseSlug", v)}
          invalid={Boolean(errors.courseSlug)}
          placeholder="Choose a course"
          options={courses.map((c) => ({ value: c.slug, label: c.title }))}
        />
      </Field>

      <Field label="Preferred editing software" htmlFor={`${source}-software`} optional>
        <SelectMenu
          id={`${source}-software`}
          value={values.software}
          onChange={(v) => set("software", v)}
          placeholder="Not sure yet"
          emptyOption="Not sure yet"
          options={EDITING_SOFTWARE.map((sw) => ({ value: sw, label: sw }))}
        />
      </Field>

      <Field label="Preferred training time" htmlFor={`${source}-time`} optional>
        <SelectMenu
          id={`${source}-time`}
          value={values.preferredTime}
          onChange={(v) => set("preferredTime", v)}
          placeholder="No preference"
          emptyOption="No preference"
          options={TRAINING_TIMES.map((t) => ({ value: t, label: t }))}
        />
      </Field>

      <Field label="Book a demo class" htmlFor={`${source}-demo`} optional hint="Demo classes run on Sundays only.">
        <SelectMenu
          id={`${source}-demo`}
          value={values.demoSlot}
          onChange={(v) => set("demoSlot", v)}
          placeholder="No demo needed"
          emptyOption="No demo needed"
          options={DEMO_SLOTS.map((t) => ({ value: t, label: t }))}
        />
      </Field>

      <Field label="Message" htmlFor={`${source}-message`} optional>
        <Textarea
          id={`${source}-message`}
          rows={compact ? 2 : 3}
          className="min-h-20"
          placeholder="Anything you'd like us to know?"
          value={values.message}
          onChange={(e) => set("message", e.target.value)}
          maxLength={1000}
        />
      </Field>

      <Checkbox
        checked={values.consent}
        onChange={(e) => set("consent", e.target.checked)}
        invalid={Boolean(errors.consent)}
        label={
          <>
            I agree that {academyName} may store these details and contact me by phone or WhatsApp about courses. My
            details are shared with the academy team only for this follow-up.{" "}
            <a href="/privacy" target="_blank" className="text-gold-soft underline-offset-2 hover:underline">
              Privacy
            </a>
          </>
        }
      />
      {errors.consent && <p className="-mt-2 text-[12.5px] text-danger">{errors.consent}</p>}

      <Turnstile onToken={setToken} resetKey={resetKey} />

      {errors.form && (
        <p role="alert" className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-[13px] text-danger">
          {errors.form}
        </p>
      )}

      <Button type="submit" size="lg" loading={submitting} className="mt-1 w-full">
        {submitting ? "Sending…" : "Send Inquiry"}
        {!submitting && <ArrowRight className="h-4 w-4 transition-transform group-hover/btn:translate-x-0.5" />}
      </Button>
      <p className="flex items-center justify-center gap-1.5 text-center text-[11.5px] text-smoke">
        <ShieldCheck className="h-3.5 w-3.5" /> No spam. We only use your details to answer your inquiry.
      </p>
    </form>
  );
}
