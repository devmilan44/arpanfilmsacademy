"use client";
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { motion } from "framer-motion";
import { ArrowRight, CircleCheck, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Checkbox, Field, Input } from "@/components/ui/Field";
import { SelectMenu } from "@/components/ui/SelectMenu";
import { RichTextEditor } from "@/components/ui/RichTextEditor";
import { SKILL_LEVELS, type SkillLevel } from "@/lib/constants";
import { isValidMobile } from "@/lib/phone";
import { cn } from "@/lib/utils";
import type { CourseOption } from "@/types";
import { Turnstile, captchaRequired } from "./Turnstile";
import { UploadDropzone, type DropzoneValue } from "./UploadDropzone";

type Errors = Record<string, string | undefined>;

function SkillPicker({
  value,
  onChange,
  invalid,
  name,
}: {
  value: SkillLevel | "";
  onChange: (v: SkillLevel) => void;
  invalid?: boolean;
  name: string;
}) {
  return (
    <div role="radiogroup" aria-label={name} className="flex flex-wrap gap-2">
      {SKILL_LEVELS.map((lvl) => (
        <button
          key={lvl}
          type="button"
          role="radio"
          aria-checked={value === lvl}
          onClick={() => onChange(lvl)}
          className={cn(
            "rounded-full border px-4 py-2 text-[13px] transition",
            value === lvl
              ? "border-gold bg-gold/15 text-gold-soft"
              : cn("border-line-strong text-mist hover:border-gold/40 hover:text-paper", invalid && "border-danger/50"),
          )}
        >
          {lvl}
        </button>
      ))}
    </div>
  );
}

function Step({ n, title, children }: { n: string; title: string; children: ReactNode }) {
  return (
    <fieldset className="card p-6 sm:p-8">
      <legend className="sr-only">{title}</legend>
      <div className="mb-6 flex items-center gap-3">
        <span className="font-mono text-[11px] text-gold">{n}</span>
        <span className="h-px w-6 bg-gold/40" />
        <h2 className="text-[15px] font-semibold text-paper">{title}</h2>
      </div>
      <div className="flex flex-col gap-5">{children}</div>
    </fieldset>
  );
}

export function ReviewSubmitForm({ courses, academyName }: { courses: CourseOption[]; academyName: string }) {
  const [v, setV] = useState({
    name: "",
    mobile: "",
    courseSlug: "",
    previousSkillLevel: "" as SkillLevel | "",
    currentSkillLevel: "" as SkillLevel | "",
    feedback: "",
    consentToPublish: false,
    website: "",
  });
  const [video, setVideo] = useState<DropzoneValue>(null);
  const [photo, setPhoto] = useState<DropzoneValue>(null);
  const [uploading, setUploading] = useState({ video: false, photo: false });
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [token, setToken] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const [done, setDone] = useState(false);
  const startedAt = useRef(0);
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);
  const inFlight = useRef(false);

  const set = <K extends keyof typeof v>(k: K, val: (typeof v)[K]) => {
    setV((s) => ({ ...s, [k]: val }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const onVideoBusy = useCallback((b: boolean) => setUploading((u) => ({ ...u, video: b })), []);
  const onPhotoBusy = useCallback((b: boolean) => setUploading((u) => ({ ...u, photo: b })), []);

  function validate() {
    const e: Errors = {};
    if (v.name.trim().length < 2) e.name = "Please enter your full name";
    if (!isValidMobile(v.mobile)) e.mobile = "Enter a valid mobile number";
    if (!v.courseSlug) e.courseSlug = "Select the course you completed";
    if (!v.previousSkillLevel) e.previousSkillLevel = "Choose your level before joining";
    if (!v.currentSkillLevel) e.currentSkillLevel = "Choose your level now";
    if (!video) e.video = "Please upload your video testimonial";
    if (!v.consentToPublish) e.consentToPublish = "Please give consent so we can publish your review";
    return e;
  }

  async function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    if (inFlight.current) return;
    if (uploading.video || uploading.photo) {
      toast.message("Please wait for the upload to finish");
      return;
    }
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      toast.error("Please complete the highlighted fields");
      document.querySelector("[aria-invalid='true'], [role='alert']")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (captchaRequired && !token) {
      setErrors({ form: "Please complete the verification check." });
      return;
    }

    inFlight.current = true;
    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...v,
          video: video ? { publicId: video.publicId } : null,
          photo: photo ? { publicId: photo.publicId } : null,
          startedAt: startedAt.current,
          turnstileToken: token,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setErrors({ ...(data.fieldErrors ?? {}), form: data.error || "Something went wrong. Please try again." });
        setResetKey((k) => k + 1);
        toast.error(data.error || "Could not submit your review");
        return;
      }
      setDone(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setErrors({ form: "Network error. Please check your connection and try again." });
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card px-6 py-14 text-center sm:px-12">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-gold/15 text-gold">
          <CircleCheck className="h-8 w-8" />
        </div>
        <h2 className="display mt-6 text-4xl">Thank you for sharing your story!</h2>
        <p className="mx-auto mt-4 max-w-md leading-relaxed text-mist">
          Your review has been received and is waiting for approval by the {academyName} team. It will appear on our
          website once it has been reviewed.
        </p>
      </motion.div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden>
        <input tabIndex={-1} autoComplete="off" value={v.website} onChange={(e) => set("website", e.target.value)} />
      </div>

      <Step n="01" title="About you">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Full name" htmlFor="r-name" error={errors.name} required>
            <Input id="r-name" autoComplete="name" value={v.name} onChange={(e) => set("name", e.target.value)} invalid={!!errors.name} maxLength={80} />
          </Field>
          <Field label="Mobile number" htmlFor="r-mobile" error={errors.mobile} required hint="Not shown publicly.">
            <Input
              id="r-mobile"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={v.mobile}
              onChange={(e) => set("mobile", e.target.value)}
              invalid={!!errors.mobile}
              maxLength={18}
            />
          </Field>
        </div>
        <Field label="Course completed" htmlFor="r-course" error={errors.courseSlug} required>
          <SelectMenu
            id="r-course"
            value={v.courseSlug}
            onChange={(x) => set("courseSlug", x)}
            invalid={!!errors.courseSlug}
            placeholder="Select your course"
            options={courses.map((c) => ({ value: c.slug, label: c.title }))}
          />
        </Field>
      </Step>

      <Step n="02" title="Your editing journey">
        <Field label="Your editing skill level before joining" error={errors.previousSkillLevel} required>
          <SkillPicker
            name="Previous skill level"
            value={v.previousSkillLevel}
            onChange={(x) => set("previousSkillLevel", x)}
            invalid={!!errors.previousSkillLevel}
          />
        </Field>
        <Field label="Your editing skill level now" error={errors.currentSkillLevel} required>
          <SkillPicker
            name="Current skill level"
            value={v.currentSkillLevel}
            onChange={(x) => set("currentSkillLevel", x)}
            invalid={!!errors.currentSkillLevel}
          />
        </Field>
        <Field label="Your learning experience" optional hint="Tip: select words, then tap B, I, the highlighter or a text size (A) to make them stand out.">
          <RichTextEditor
            id="r-feedback"
            aria-label="Your learning experience"
            placeholder="What did you learn? How has the training helped you?"
            value={v.feedback}
            onChange={(x) => set("feedback", x)}
            maxLength={2000}
          />
        </Field>
      </Step>

      <Step n="03" title="Video & photo">
        <Field label="Video testimonial" error={errors.video} required>
          <UploadDropzone
            kind="review-video"
            label="Tap to upload your video"
            value={video}
            onChange={(x) => {
              setVideo(x);
              setErrors((e) => ({ ...e, video: undefined }));
            }}
            onBusyChange={onVideoBusy}
          />
        </Field>
        <Field label="Profile photo" optional error={errors.photo}>
          <UploadDropzone kind="review-photo" label="Upload a photo of yourself" value={photo} onChange={setPhoto} onBusyChange={onPhotoBusy} compact />
        </Field>
      </Step>

      <div className="card flex flex-col gap-5 p-6 sm:p-8">
        <Checkbox
          checked={v.consentToPublish}
          onChange={(e) => set("consentToPublish", e.target.checked)}
          invalid={!!errors.consentToPublish}
          label={
            <>
              I confirm I trained at {academyName} and I give consent for {academyName} to publish my name, photo, written
              review and video on its website and social media. My mobile number will not be published. I can ask for my
              review to be removed at any time.
            </>
          }
        />
        {errors.consentToPublish && <p className="-mt-3 text-[12.5px] text-danger">{errors.consentToPublish}</p>}
        <Turnstile onToken={setToken} resetKey={resetKey} />
        {errors.form && (
          <p role="alert" className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-[13px] text-danger">
            {errors.form}
          </p>
        )}
        <Button type="submit" size="lg" loading={submitting} disabled={uploading.video || uploading.photo} className="w-full">
          {uploading.video || uploading.photo ? "Waiting for upload…" : submitting ? "Submitting…" : "Submit my review"}
          {!submitting && !uploading.video && !uploading.photo && <ArrowRight className="h-4 w-4" />}
        </Button>
        <p className="flex items-center justify-center gap-1.5 text-center text-[11.5px] text-smoke">
          <ShieldCheck className="h-3.5 w-3.5" /> Reviews are published only after approval by our team.
        </p>
      </div>
    </form>
  );
}
