"use client";
/* eslint-disable @next/next/no-img-element -- local photo preview (blob URL) */
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Camera, CircleCheck, LoaderCircle, Lock, RefreshCw, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonClass } from "@/components/ui/Button";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/Field";
import { SelectMenu } from "@/components/ui/SelectMenu";
import { DatePicker, toISODate } from "@/components/ui/DatePicker";
import { WhatsAppIcon } from "@/components/icons/Brand";
import { ApertureMark } from "@/components/layout/Logo";
import { useCloudinaryUpload } from "@/hooks/useCloudinaryUpload";
import {
  EDITING_SOFTWARE,
  GENDERS,
  HEARD_FROM,
  INDIAN_STATES,
  LAPTOP_OPTIONS,
  QUALIFICATIONS,
  SKILL_LEVELS,
  TRAINING_TIMES,
  type UploadKind,
} from "@/lib/constants";
import { formatAadhaarInput, isValidAadhaar } from "@/lib/aadhaar";
import { isValidMobile, waLink } from "@/lib/phone";
import { cn } from "@/lib/utils";
import type { CourseOption } from "@/types";
import { Turnstile, captchaRequired } from "./Turnstile";
import { UploadDropzone, type DropzoneValue } from "./UploadDropzone";
import { EAadhaarUpload } from "./EAadhaarUpload";

type Errors = Record<string, string | undefined>;
const opts = (list: readonly string[]) => list.map((x) => ({ value: x, label: x }));

function Section({ n, title, aside, children }: { n: string; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <fieldset className="border-t border-line px-5 py-7 sm:px-9 sm:py-9">
      <legend className="sr-only">{title}</legend>
      <div className="mb-6 flex items-center gap-3">
        <span className="grid h-7 w-7 place-items-center rounded-full border border-gold/40 font-mono text-[11px] text-gold">
          {n}
        </span>
        <h2 className="text-[15px] font-semibold uppercase tracking-[0.12em] text-paper">{title}</h2>
        {aside && <span className="ml-auto">{aside}</span>}
      </div>
      <div className="flex flex-col gap-5">{children}</div>
    </fieldset>
  );
}

/** Passport-size photo box, like the one in the corner of a paper admission form. */
function PhotoBox({
  value,
  onChange,
  onBusyChange,
  error,
}: {
  value: DropzoneValue;
  onChange: (v: DropzoneValue) => void;
  onBusyChange: (b: boolean) => void;
  error?: string;
}) {
  const { state, upload } = useCloudinaryUpload("registration-photo");
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const busy = state.status === "checking" || state.status === "uploading";
  const busyRef = useRef(onBusyChange);
  useEffect(() => {
    busyRef.current = onBusyChange;
  });
  useEffect(() => {
    busyRef.current(busy);
  }, [busy]);
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  async function handle(file?: File) {
    if (!file || busy) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    onChange(null);
    const asset = await upload(file);
    if (asset) onChange({ publicId: asset.publicId, url: asset.url, previewUrl: url });
  }

  const shown = value ? (value.previewUrl ?? value.url) : busy ? preview : null;
  const err = state.status === "error" ? state.error : error;
  return (
    <div className="flex flex-col items-center gap-2">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        className="sr-only"
        aria-label="Upload passport-size photo"
        onChange={(e) => {
          void handle(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className={cn(
          "group relative grid aspect-[3/4] w-32 place-items-center overflow-hidden rounded-xl border border-dashed bg-coal/70 text-center transition sm:w-36",
          err ? "border-danger/60" : value ? "border-ok/40 border-solid" : "border-line-strong hover:border-gold/60",
        )}
      >
        {shown ? (
          <>
            <img src={shown} alt="Your photo" className="absolute inset-0 h-full w-full object-cover" />
            {busy ? (
              <span className="absolute inset-0 grid place-items-center bg-black/60">
                <LoaderCircle className="h-6 w-6 animate-spin text-gold" />
              </span>
            ) : (
              <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-black/60 py-1.5 text-[11px] text-paper opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
                <RefreshCw className="h-3 w-3" /> Change
              </span>
            )}
          </>
        ) : (
          <span className="flex flex-col items-center gap-2 px-3 text-mist">
            <Camera className="h-6 w-6 text-gold" strokeWidth={1.6} />
            <span className="text-[12px] leading-snug">
              Passport-size
              <br />
              photo<span className="text-gold">*</span>
            </span>
          </span>
        )}
      </button>
      {err ? (
        <p role="alert" className="max-w-36 text-center text-[11.5px] text-danger">
          {err}
        </p>
      ) : (
        <p className="text-[11px] text-smoke">Clear face, plain background</p>
      )}
    </div>
  );
}

/** Ask the server to delete an upload the visitor replaced or removed (never blocks the form). */
function discardUpload(publicId: string, kind: UploadKind) {
  void fetch("/api/uploads/discard", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ publicId, kind }),
    keepalive: true, // still sent if the page is closing
  }).catch(() => {});
}

/**
 * State for one upload (photo, Aadhaar side, e-Aadhaar): whenever its file is
 * replaced or removed, the previous file is deleted from Cloudinary.
 */
function useUploadSlot(kind: UploadKind) {
  const [value, setValue] = useState<DropzoneValue>(null);
  const current = useRef<DropzoneValue>(null);
  const set = useCallback(
    (next: DropzoneValue) => {
      const prev = current.current;
      if (prev && prev.publicId !== next?.publicId) discardUpload(prev.publicId, kind);
      current.current = next;
      setValue(next);
    },
    [kind],
  );
  return [value, set, current] as const;
}

const today = new Date();
const yearsAgo = (n: number) => toISODate(new Date(today.getFullYear() - n, today.getMonth(), today.getDate()));

export function RegistrationForm({
  courses,
  academyName,
  whatsapp,
  defaultCourse = "",
}: {
  courses: CourseOption[];
  academyName: string;
  whatsapp: string;
  defaultCourse?: string;
}) {
  const [v, setV] = useState({
    name: "",
    guardianName: "",
    dob: "",
    gender: "",
    qualification: "",
    mobile: "",
    alternateMobile: "",
    email: "",
    address: "",
    city: "",
    state: "Gujarat",
    pincode: "",
    courseSlug: courses.some((c) => c.slug === defaultCourse) ? defaultCourse : "",
    batchTime: "",
    software: "",
    experience: "",
    laptop: "",
    heardFrom: "",
    aadhaarNumber: "",
    declaration: false,
    website: "",
  });
  const [photo, setPhoto, photoRef] = useUploadSlot("registration-photo");
  const [front, setFront, frontRef] = useUploadSlot("aadhaar");
  const [back, setBack, backRef] = useUploadSlot("aadhaar");
  const [eAadhaar, setEAadhaar, eAadhaarRef] = useUploadSlot("aadhaar");
  const submitted = useRef(false);
  const [aadhaarMode, setAadhaarMode] = useState<"photos" | "e-aadhaar">("photos");
  const [busy, setBusy] = useState({ photo: false, front: false, back: false, pdf: false });
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [token, setToken] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const [done, setDone] = useState<{ no: string; name: string; course: string } | null>(null);
  const startedAt = useRef(0);
  const inFlight = useRef(false);
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  // Leaving the page without submitting: the uploads can't be used any more, so delete them.
  // (Skipped when the page is kept in the back/forward cache and could still be submitted.)
  useEffect(() => {
    const onHide = (e: PageTransitionEvent) => {
      if (e.persisted || submitted.current) return;
      for (const [ref, kind] of [
        [photoRef, "registration-photo"],
        [frontRef, "aadhaar"],
        [backRef, "aadhaar"],
        [eAadhaarRef, "aadhaar"],
      ] as const) {
        if (ref.current) discardUpload(ref.current.publicId, kind);
      }
    };
    window.addEventListener("pagehide", onHide);
    return () => window.removeEventListener("pagehide", onHide);
  }, [photoRef, frontRef, backRef, eAadhaarRef]);

  const uploading = busy.photo || (aadhaarMode === "photos" ? busy.front || busy.back : busy.pdf);
  const set = <K extends keyof typeof v>(k: K, val: (typeof v)[K]) => {
    setV((s) => ({ ...s, [k]: val }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const onPhotoBusy = useCallback((b: boolean) => setBusy((s) => ({ ...s, photo: b })), []);
  const onFrontBusy = useCallback((b: boolean) => setBusy((s) => ({ ...s, front: b })), []);
  const onBackBusy = useCallback((b: boolean) => setBusy((s) => ({ ...s, back: b })), []);
  const onPdfBusy = useCallback((b: boolean) => setBusy((s) => ({ ...s, pdf: b })), []);

  function validate() {
    const e: Errors = {};
    if (!photo) e.photo = "Please upload your photo";
    if (v.name.trim().length < 2) e.name = "Enter your full name";
    if (v.guardianName.trim().length < 2) e.guardianName = "Enter your father's / guardian's name";
    if (!v.dob) e.dob = "Select your date of birth";
    if (!v.gender) e.gender = "Select gender";
    if (!v.qualification) e.qualification = "Select your qualification";
    if (!isValidMobile(v.mobile)) e.mobile = "Enter a valid mobile number";
    if (v.alternateMobile && !isValidMobile(v.alternateMobile)) e.alternateMobile = "Enter a valid mobile number";
    if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) e.email = "Enter a valid email";
    if (v.address.trim().length < 5) e.address = "Enter your full address";
    if (v.city.trim().length < 2) e.city = "Enter your city";
    if (!v.state) e.state = "Select your state";
    if (!/^[1-9]\d{5}$/.test(v.pincode)) e.pincode = "Enter a valid 6-digit PIN code";
    if (!v.courseSlug) e.courseSlug = "Select a course";
    if (!v.batchTime) e.batchTime = "Select a batch time";
    if (!v.experience) e.experience = "Select your editing experience";
    if (!isValidAadhaar(v.aadhaarNumber)) e.aadhaarNumber = "Enter a valid 12-digit Aadhaar number";
    if (aadhaarMode === "e-aadhaar") {
      if (!eAadhaar) e.aadhaarFront = "Upload your e-Aadhaar PDF";
    } else {
      if (!front) e.aadhaarFront = "Upload the front side of your Aadhaar card";
      if (!back) e.aadhaarBack = "Upload the back side of your Aadhaar card";
    }
    if (!v.declaration) e.declaration = "Please accept the declaration";
    return e;
  }

  async function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    if (inFlight.current) return;
    if (uploading) {
      toast.message("Please wait for the upload to finish");
      return;
    }
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      toast.error("Please complete the highlighted fields");
      requestAnimationFrame(() =>
        document.querySelector("[aria-invalid='true'], [role='alert']")?.scrollIntoView({ behavior: "smooth", block: "center" }),
      );
      return;
    }
    if (captchaRequired && !token) {
      setErrors({ form: "Please complete the verification check." });
      return;
    }

    inFlight.current = true;
    setSubmitting(true);
    try {
      const res = await fetch("/api/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...v,
          photo: { publicId: photo!.publicId },
          aadhaarSource: aadhaarMode,
          aadhaarFront: { publicId: (aadhaarMode === "e-aadhaar" ? eAadhaar : front)!.publicId },
          aadhaarBack: aadhaarMode === "e-aadhaar" ? null : { publicId: back!.publicId },
          startedAt: startedAt.current,
          turnstileToken: token,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setErrors({ ...(data.fieldErrors ?? {}), form: data.error || "Something went wrong. Please try again." });
        setResetKey((k) => k + 1);
        toast.error(data.error || "Could not submit your registration");
        return;
      }
      submitted.current = true;
      // Files of the Aadhaar option that wasn't used are not part of the registration: delete them.
      if (aadhaarMode === "e-aadhaar") {
        setFront(null);
        setBack(null);
      } else setEAadhaar(null);
      setDone({
        no: data.registrationNo,
        name: v.name.trim(),
        course: courses.find((c) => c.slug === v.courseSlug)?.title ?? "",
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setErrors({ form: "Network error. Please check your connection and try again." });
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  if (done) {
    const wa = whatsapp
      ? waLink(
          whatsapp,
          `Hello ${academyName}, I have submitted my registration${done.no ? ` (${done.no})` : ""} for ${done.course}. My name is ${done.name}.`,
        )
      : "";
    return (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card px-6 py-14 text-center sm:px-12">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-gold/15 text-gold">
          <CircleCheck className="h-8 w-8" />
        </div>
        <h2 className="display mt-6 text-4xl">Registration received!</h2>
        {done.no && (
          <div className="mx-auto mt-6 inline-flex flex-col items-center rounded-2xl border border-gold/30 bg-gold/[0.06] px-8 py-4">
            <span className="font-mono text-[10.5px] uppercase tracking-[0.25em] text-smoke">Registration no.</span>
            <span className="mt-1 font-mono text-2xl tracking-wider text-gold-soft">{done.no}</span>
          </div>
        )}
        <p className="mx-auto mt-6 max-w-md leading-relaxed text-mist">
          Thank you, {done.name}. The {academyName} team will check your details and contact you on your mobile number to
          confirm your admission{done.course ? ` to ${done.course}` : ""}. Please keep your registration number for
          reference.
        </p>
        {wa && (
          <a href={wa} target="_blank" rel="noopener noreferrer" className={buttonClass("outline", "md", "mt-8")}>
            <WhatsAppIcon className="h-4 w-4 text-[#25D366]" /> Message us on WhatsApp
          </a>
        )}
      </motion.div>
    );
  }

  const formDate = new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(today);

  return (
    <form onSubmit={onSubmit} noValidate className="card overflow-hidden">
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden>
        <input tabIndex={-1} autoComplete="off" value={v.website} onChange={(e) => set("website", e.target.value)} />
      </div>

      {/* Form header, like the top of a printed admission form */}
      <div className="relative flex flex-col gap-4 bg-[linear-gradient(120deg,rgb(201_169_110/0.14),transparent_60%)] px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-9">
        <div className="flex items-center gap-3">
          <ApertureMark className="h-9 w-9 shrink-0 text-gold" />
          <div>
            <p className="font-display text-xl leading-tight text-paper">{academyName}</p>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.28em] text-gold-soft">Student Registration Form</p>
          </div>
        </div>
        <dl className="flex flex-wrap gap-x-6 gap-y-1 whitespace-nowrap font-mono text-[11px] text-mist sm:flex-col sm:text-right">
          <div>
            <dt className="inline text-smoke">Reg. no: </dt>
            <dd className="inline">Given after submit</dd>
          </div>
          <div>
            <dt className="inline text-smoke">Date: </dt>
            <dd className="inline" suppressHydrationWarning>
              {formDate}
            </dd>
          </div>
        </dl>
      </div>

      <Section n="1" title="Personal details">
        <div className="flex flex-col-reverse gap-6 sm:flex-row sm:items-start">
          <div className="grid min-w-0 flex-1 gap-5">
            <Field label="Student's full name" htmlFor="g-name" error={errors.name} required hint="As written on your Aadhaar card">
              <Input id="g-name" autoComplete="name" value={v.name} onChange={(e) => set("name", e.target.value)} invalid={!!errors.name} maxLength={80} />
            </Field>
            <Field label="Father's / guardian's name" htmlFor="g-guardian" error={errors.guardianName} required>
              <Input id="g-guardian" value={v.guardianName} onChange={(e) => set("guardianName", e.target.value)} invalid={!!errors.guardianName} maxLength={80} />
            </Field>
          </div>
          <PhotoBox
            value={photo}
            onChange={(x) => {
              setPhoto(x);
              setErrors((e) => ({ ...e, photo: undefined }));
            }}
            onBusyChange={onPhotoBusy}
            error={errors.photo}
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Date of birth" htmlFor="g-dob" error={errors.dob} required>
            <DatePicker
              id="g-dob"
              value={v.dob}
              onChange={(x) => set("dob", x)}
              invalid={!!errors.dob}
              min={yearsAgo(80)}
              max={yearsAgo(10)}
            />
          </Field>
          <Field label="Gender" htmlFor="g-gender" error={errors.gender} required>
            <SelectMenu id="g-gender" value={v.gender} onChange={(x) => set("gender", x)} invalid={!!errors.gender} placeholder="Select" options={opts(GENDERS)} />
          </Field>
          <Field label="Qualification" htmlFor="g-qual" error={errors.qualification} required>
            <SelectMenu id="g-qual" value={v.qualification} onChange={(x) => set("qualification", x)} invalid={!!errors.qualification} placeholder="Select" options={opts(QUALIFICATIONS)} />
          </Field>
        </div>
      </Section>

      <Section n="2" title="Contact & address">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Mobile number" htmlFor="g-mobile" error={errors.mobile} required hint="We'll contact you on this number">
            <Input id="g-mobile" type="tel" inputMode="tel" autoComplete="tel" value={v.mobile} onChange={(e) => set("mobile", e.target.value)} invalid={!!errors.mobile} maxLength={18} />
          </Field>
          <Field label="Parent / alternate mobile" htmlFor="g-alt" error={errors.alternateMobile} optional>
            <Input id="g-alt" type="tel" inputMode="tel" value={v.alternateMobile} onChange={(e) => set("alternateMobile", e.target.value)} invalid={!!errors.alternateMobile} maxLength={18} />
          </Field>
        </div>
        <Field label="Email" htmlFor="g-email" error={errors.email} optional>
          <Input id="g-email" type="email" inputMode="email" autoComplete="email" value={v.email} onChange={(e) => set("email", e.target.value)} invalid={!!errors.email} maxLength={120} />
        </Field>
        <Field label="Full address" htmlFor="g-address" error={errors.address} required>
          <Textarea id="g-address" rows={3} autoComplete="street-address" placeholder="House no., street, area" value={v.address} onChange={(e) => set("address", e.target.value)} invalid={!!errors.address} maxLength={400} className="min-h-24" />
        </Field>
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="City / village" htmlFor="g-city" error={errors.city} required>
            <Input id="g-city" autoComplete="address-level2" value={v.city} onChange={(e) => set("city", e.target.value)} invalid={!!errors.city} maxLength={60} />
          </Field>
          <Field label="State" htmlFor="g-state" error={errors.state} required>
            <SelectMenu id="g-state" value={v.state} onChange={(x) => set("state", x)} invalid={!!errors.state} placeholder="Select state" options={opts(INDIAN_STATES)} />
          </Field>
          <Field label="PIN code" htmlFor="g-pin" error={errors.pincode} required>
            <Input
              id="g-pin"
              inputMode="numeric"
              autoComplete="postal-code"
              value={v.pincode}
              onChange={(e) => set("pincode", e.target.value.replace(/\D/g, "").slice(0, 6))}
              invalid={!!errors.pincode}
            />
          </Field>
        </div>
      </Section>

      <Section n="3" title="Course details">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Course" htmlFor="g-course" error={errors.courseSlug} required>
            <SelectMenu id="g-course" value={v.courseSlug} onChange={(x) => set("courseSlug", x)} invalid={!!errors.courseSlug} placeholder="Select course" options={courses.map((c) => ({ value: c.slug, label: c.title }))} />
          </Field>
          <Field label="Batch time" htmlFor="g-batch" error={errors.batchTime} required>
            <SelectMenu id="g-batch" value={v.batchTime} onChange={(x) => set("batchTime", x)} invalid={!!errors.batchTime} placeholder="Select batch" options={opts(TRAINING_TIMES)} />
          </Field>
          <Field label="Editing experience" htmlFor="g-exp" error={errors.experience} required>
            <SelectMenu id="g-exp" value={v.experience} onChange={(x) => set("experience", x)} invalid={!!errors.experience} placeholder="Select level" options={opts(SKILL_LEVELS)} />
          </Field>
          <Field label="Software you want to learn" htmlFor="g-sw" optional>
            <SelectMenu id="g-sw" value={v.software} onChange={(x) => set("software", x)} placeholder="Select software" emptyOption="Not sure yet" options={opts(EDITING_SOFTWARE)} />
          </Field>
          <Field label="Do you have your own laptop?" htmlFor="g-laptop" optional>
            <SelectMenu id="g-laptop" value={v.laptop} onChange={(x) => set("laptop", x)} placeholder="Select" options={opts(LAPTOP_OPTIONS)} />
          </Field>
          <Field label="How did you hear about us?" htmlFor="g-heard" optional>
            <SelectMenu id="g-heard" value={v.heardFrom} onChange={(x) => set("heardFrom", x)} placeholder="Select" options={opts(HEARD_FROM)} />
          </Field>
        </div>
      </Section>

      <Section
        n="4"
        title="Identity proof (Aadhaar)"
        aside={
          <span className="hidden items-center gap-1.5 rounded-full border border-ok/30 bg-ok/[0.06] px-3 py-1 text-[11px] text-ok sm:inline-flex">
            <Lock className="h-3 w-3" /> Stored privately
          </span>
        }
      >
        <Field
          label="Aadhaar number"
          htmlFor="g-aadhaar"
          error={errors.aadhaarNumber}
          required
          hint="Used only to verify your identity. Stored encrypted and seen only by the academy admin."
        >
          <Input
            id="g-aadhaar"
            inputMode="numeric"
            autoComplete="off"
            placeholder="XXXX XXXX XXXX"
            value={v.aadhaarNumber}
            onChange={(e) => set("aadhaarNumber", formatAadhaarInput(e.target.value))}
            invalid={!!errors.aadhaarNumber}
            className="font-mono tracking-wider sm:max-w-xs"
          />
        </Field>
        <div role="radiogroup" aria-label="How do you want to upload your Aadhaar?" className="grid grid-cols-2 gap-1 rounded-2xl border border-line bg-coal/60 p-1 sm:max-w-md">
          {(
            [
              ["photos", "Card photos", "Front & back"],
              ["e-aadhaar", "e-Aadhaar PDF", "From UIDAI / mAadhaar"],
            ] as const
          ).map(([mode, title, sub]) => (
            <button
              key={mode}
              type="button"
              role="radio"
              aria-checked={aadhaarMode === mode}
              onClick={() => {
                setAadhaarMode(mode);
                setErrors((e) => ({ ...e, aadhaarFront: undefined, aadhaarBack: undefined }));
              }}
              className={cn(
                "rounded-xl px-3 py-2.5 text-left transition",
                aadhaarMode === mode ? "bg-gold/15 text-gold-soft ring-1 ring-gold/40" : "text-mist hover:bg-white/[0.04] hover:text-paper",
              )}
            >
              <span className="block text-[13px] font-medium">{title}</span>
              <span className="block text-[11px] text-smoke">{sub}</span>
            </button>
          ))}
        </div>
        <div className={aadhaarMode === "e-aadhaar" ? undefined : "hidden"}>
          <Field label="e-Aadhaar PDF" error={aadhaarMode === "e-aadhaar" ? errors.aadhaarFront : undefined} required>
            <EAadhaarUpload
              value={eAadhaar}
              onChange={(x) => {
                setEAadhaar(x);
                setErrors((e) => ({ ...e, aadhaarFront: undefined }));
              }}
              onBusyChange={onPdfBusy}
            />
          </Field>
        </div>
        <div className={aadhaarMode === "photos" ? "grid gap-5 sm:grid-cols-2" : "hidden"}>
          <Field label="Aadhaar card – front side" error={aadhaarMode === "photos" ? errors.aadhaarFront : undefined} required>
            <UploadDropzone
              kind="aadhaar"
              label="Upload front side"
              hint="Photo or scan · name, photo & number clearly visible"
              value={front}
              onChange={(x) => {
                setFront(x);
                setErrors((e) => ({ ...e, aadhaarFront: undefined }));
              }}
              onBusyChange={onFrontBusy}
              compact
            />
          </Field>
          <Field label="Aadhaar card – back side" error={errors.aadhaarBack} required>
            <UploadDropzone
              kind="aadhaar"
              label="Upload back side"
              hint="Photo or scan · address clearly visible"
              value={back}
              onChange={(x) => {
                setBack(x);
                setErrors((e) => ({ ...e, aadhaarBack: undefined }));
              }}
              onBusyChange={onBackBusy}
              compact
            />
          </Field>
        </div>
        <p className="flex items-start gap-2 text-[12px] leading-relaxed text-smoke">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ok" />
          Your Aadhaar card images are kept in private storage. They are never shown on the website and can only be opened
          by the academy&apos;s admin. You can ask us to delete them at any time.
        </p>
      </Section>

      <Section n="5" title="Declaration">
        <Checkbox
          checked={v.declaration}
          onChange={(e) => set("declaration", e.target.checked)}
          invalid={!!errors.declaration}
          label={
            <>
              I hereby declare that the information given above is true and correct to the best of my knowledge. I agree to
              {" "}{academyName} keeping my details and Aadhaar card copy for admission and record purposes, as described in the{" "}
              <a href="/privacy" target="_blank" className="text-gold-soft underline underline-offset-2">
                privacy policy
              </a>
              .
            </>
          }
        />
        {errors.declaration && <p role="alert" className="-mt-3 text-[12.5px] text-danger">{errors.declaration}</p>}
        <Turnstile onToken={setToken} resetKey={resetKey} />
        {errors.form && (
          <p role="alert" className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-[13px] text-danger">
            {errors.form}
          </p>
        )}
        <Button type="submit" size="lg" loading={submitting} disabled={uploading} className="w-full">
          {uploading ? "Waiting for upload…" : submitting ? "Submitting…" : "Submit registration"}
          {!submitting && !uploading && <ArrowRight className="h-4 w-4" />}
        </Button>
      </Section>
    </form>
  );
}
