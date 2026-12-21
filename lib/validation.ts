import { z } from "zod";
import {
  INQUIRY_STATUSES,
  REVIEW_STATUSES,
  SKILL_LEVELS,
  STUDENT_STATUSES,
  EDITING_SOFTWARE,
  TRAINING_TIMES,
  DEMO_SLOTS,
  GENDERS,
  QUALIFICATIONS,
  INDIAN_STATES,
  LAPTOP_OPTIONS,
  HEARD_FROM,
  REGISTRATION_STATUSES,
} from "./constants";
import { normalizeMobile } from "./phone";
import { isValidAadhaar } from "./aadhaar";
import { extractInstagramUrl } from "./instagram";

/** Trim, collapse whitespace, strip control characters and angle brackets. */
export function cleanText(value: unknown, max = 2000) {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, max);
}

const text = (max: number) => z.string().transform((v) => cleanText(v, max));
const requiredText = (label: string, min: number, max: number) =>
  text(max).pipe(z.string().min(min, { message: `${label} is required` }));

export const mobileSchema = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const n = normalizeMobile(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: "Enter a valid mobile number" });
      return z.NEVER;
    }
    return n;
  });

const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https?:\/\/[^\s]+$/i.test(v), { message: "Enter a valid URL (https://…)" })
  .optional()
  .default("");

const slug = z
  .string()
  .trim()
  .min(1, { message: "Select a course" })
  .max(80)
  .regex(/^[a-z0-9-]+$/, { message: "Invalid course" });

// ───────────────────────── Public forms ─────────────────────────

export const inquirySchema = z.object({
  name: requiredText("Full name", 2, 80),
  mobile: mobileSchema,
  courseSlug: slug,
  preferredTime: z.enum(["", ...TRAINING_TIMES]).optional().default(""),
  demoSlot: z.enum(["", ...DEMO_SLOTS]).optional().default(""),
  software: z.enum(["", ...EDITING_SOFTWARE]).optional().default(""),
  message: text(1000).optional().default(""),
  consent: z.literal(true, { message: "Please agree so we can contact you" }),
  source: text(40).optional().default("website"),
  // anti-bot
  website: z.string().max(500).optional().default(""), // honeypot (checked by looksLikeBot)
  startedAt: z.number().optional(),
  turnstileToken: z.string().max(4096).optional().default(""),
});
export type InquiryInput = z.input<typeof inquirySchema>;

const uploadRef = z.object({ publicId: z.string().min(3).max(300) });

export const reviewSubmissionSchema = z.object({
  name: requiredText("Full name", 2, 80),
  mobile: mobileSchema,
  courseSlug: slug,
  previousSkillLevel: z.enum(SKILL_LEVELS, { message: "Select your previous skill level" }),
  currentSkillLevel: z.enum(SKILL_LEVELS, { message: "Select your current skill level" }),
  feedback: text(2000).optional().default(""),
  video: uploadRef,
  photo: uploadRef.optional().nullable(),
  consentToPublish: z.literal(true, {
    message: "Please allow us to publish your review",
  }),
  website: z.string().max(500).optional().default(""),
  startedAt: z.number().optional(),
  turnstileToken: z.string().max(4096).optional().default(""),
});

const optionalMobile = z
  .string()
  .trim()
  .max(30)
  .optional()
  .default("")
  .transform((v, ctx) => {
    if (!v) return "";
    const n = normalizeMobile(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: "Enter a valid mobile number" });
      return z.NEVER;
    }
    return n;
  });

/** Date of birth "YYYY-MM-DD": the student must be 10–80 years old. */
const dobSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, { message: "Enter your date of birth" })
  .refine(
    (v) => {
      const d = new Date(`${v}T00:00:00Z`);
      if (Number.isNaN(d.getTime())) return false;
      const age = (Date.now() - d.getTime()) / (365.25 * 24 * 3600 * 1000);
      return age >= 10 && age <= 80;
    },
    { message: "Enter a valid date of birth" },
  );

export const registrationSchema = z.object({
  name: requiredText("Full name", 2, 80),
  guardianName: requiredText("Father's / guardian's name", 2, 80),
  dob: dobSchema,
  gender: z.enum(GENDERS, { message: "Select gender" }),
  qualification: z.enum(QUALIFICATIONS, { message: "Select your qualification" }),
  mobile: mobileSchema,
  alternateMobile: optionalMobile,
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(120)
    .refine((v) => v === "" || z.string().email().safeParse(v).success, { message: "Enter a valid email" })
    .optional()
    .default(""),
  address: requiredText("Address", 5, 400),
  city: requiredText("City", 2, 60),
  state: z.enum(INDIAN_STATES, { message: "Select your state" }),
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, { message: "Enter a valid 6-digit PIN code" }),
  courseSlug: slug,
  batchTime: z.enum(TRAINING_TIMES, { message: "Select a batch time" }),
  software: z.enum(["", ...EDITING_SOFTWARE]).optional().default(""),
  experience: z.enum(SKILL_LEVELS, { message: "Select your editing experience" }),
  laptop: z.enum(["", ...LAPTOP_OPTIONS]).optional().default(""),
  heardFrom: z.enum(["", ...HEARD_FROM]).optional().default(""),
  aadhaarNumber: z
    .string()
    .trim()
    .max(20)
    .refine(isValidAadhaar, { message: "Enter a valid 12-digit Aadhaar number" }),
  photo: uploadRef,
  /** "e-aadhaar": one image converted from the e-Aadhaar PDF (both sides on one page). */
  aadhaarSource: z.enum(["photos", "e-aadhaar"]).optional().default("photos"),
  aadhaarFront: uploadRef,
  aadhaarBack: uploadRef.optional().nullable(),
  declaration: z.literal(true, { message: "Please accept the declaration" }),
  website: z.string().max(500).optional().default(""),
  startedAt: z.number().optional(),
  turnstileToken: z.string().max(4096).optional().default(""),
}).superRefine((v, ctx) => {
  if (v.aadhaarSource === "photos" && !v.aadhaarBack?.publicId) {
    ctx.addIssue({ code: "custom", path: ["aadhaarBack"], message: "Upload the back side of your Aadhaar card" });
  }
});

// ───────────────────────── Admin forms ─────────────────────────

export const registrationUpdateSchema = z.object({
  status: z.enum(REGISTRATION_STATUSES).optional(),
  notes: text(2000).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email({ message: "Enter a valid email" }).max(120),
  password: z.string().min(1, { message: "Enter your password" }).max(200),
});

export const courseSchema = z.object({
  title: requiredText("Course name", 2, 100),
  slug: z
    .string()
    .trim()
    .max(80)
    .regex(/^[a-z0-9-]*$/, { message: "Use lowercase letters, numbers and dashes" })
    .optional()
    .default(""),
  tagline: text(140).optional().default(""),
  description: text(1200).optional().default(""),
  highlights: z.array(text(120)).max(12).default([]),
  duration: text(60).optional().default(""),
  imageUrl: optionalUrl,
  imagePublicId: text(300).optional().default(""),
  active: z.boolean().default(true),
});

export const reelSchema = z.object({
  // Optional Instagram link (or embed code), normalised to the clean link. Hidden in the admin for now.
  url: z
    .string()
    .trim()
    .max(20_000)
    .optional()
    .default("")
    .transform((v) => (v ? (extractInstagramUrl(v) ?? "") : "")),
  title: text(100).optional().default(""),
  description: text(300).optional().default(""),
  thumbnailUrl: optionalUrl,
  thumbnailPublicId: text(300).optional().default(""),
  videoPublicId: text(300).optional().default(""),
  removeVideo: z.boolean().optional().default(false),
  active: z.boolean().default(true),
});

export const studentSchema = z.object({
  name: requiredText("Full name", 2, 80),
  mobile: mobileSchema,
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(120)
    .refine((v) => v === "" || z.string().email().safeParse(v).success, { message: "Enter a valid email" })
    .optional()
    .default(""),
  photoUrl: optionalUrl,
  photoPublicId: text(300).optional().default(""),
  courseSlug: slug,
  joiningDate: z.string().trim().max(30).optional().default(""),
  status: z.enum(STUDENT_STATUSES).default("active"),
  notes: text(2000).optional().default(""),
  // Admission details: the same fields as the website registration form.
  guardianName: requiredText("Father's / guardian's name", 2, 80),
  dob: dobSchema,
  gender: z.enum(GENDERS, { message: "Select gender" }),
  qualification: z.enum(QUALIFICATIONS, { message: "Select qualification" }),
  alternateMobile: optionalMobile,
  address: requiredText("Address", 5, 400),
  city: requiredText("City", 2, 60),
  state: z.enum(INDIAN_STATES, { message: "Select state" }),
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, { message: "Enter a valid 6-digit PIN code" }),
  batchTime: z.enum(TRAINING_TIMES, { message: "Select a batch time" }),
  experience: z.enum(SKILL_LEVELS, { message: "Select editing experience" }),
  software: z.enum(["", ...EDITING_SOFTWARE]).optional().default(""),
  laptop: z.enum(["", ...LAPTOP_OPTIONS]).optional().default(""),
  heardFrom: z.enum(["", ...HEARD_FROM]).optional().default(""),
  /** Blank when editing = keep the saved number. */
  aadhaarNumber: z
    .string()
    .trim()
    .max(20)
    .optional()
    .default("")
    .refine((v) => v === "" || isValidAadhaar(v), { message: "Enter a valid 12-digit Aadhaar number" }),
  aadhaarSource: z.enum(["photos", "e-aadhaar"]).optional().default("photos"),
  /** Cloudinary public ids of the (private) Aadhaar images; "" = none. */
  aadhaarFrontId: z.string().trim().max(300).optional().default(""),
  aadhaarBackId: z.string().trim().max(300).optional().default(""),
});

export const adminReviewSchema = z.object({
  name: requiredText("Full name", 2, 80),
  mobile: mobileSchema,
  courseSlug: slug,
  previousSkillLevel: z.enum(SKILL_LEVELS),
  currentSkillLevel: z.enum(SKILL_LEVELS),
  feedback: text(2000).optional().default(""),
  videoPublicId: text(300).optional().default(""),
  photoPublicId: text(300).optional().default(""),
  removePhoto: z.boolean().optional().default(false),
  status: z.enum(REVIEW_STATUSES).default("pending"),
  featured: z.boolean().default(false),
  consentToPublish: z.boolean().default(false),
  showMobile: z.boolean().default(false),
});

export const inquiryUpdateSchema = z.object({
  status: z.enum(INQUIRY_STATUSES).optional(),
  notes: text(2000).optional(),
});

export const socialSchema = z.object({
  instagram: optionalUrl,
  youtube: optionalUrl,
  facebook: optionalUrl,
  whatsapp: z
    .string()
    .trim()
    .max(30)
    .refine((v) => v === "" || normalizeMobile(v) !== null, { message: "Enter a valid WhatsApp number" })
    .optional()
    .default(""),
  otherLinks: z
    .array(z.object({ label: requiredText("Label", 1, 40), url: z.string().trim().url().max(500) }))
    .max(8)
    .default([]),
});

export const settingsSchema = z.object({
  academyName: requiredText("Academy name", 2, 80),
  tagline: text(120).optional().default(""),
  logoUrl: optionalUrl,
  logoPublicId: text(300).optional().default(""),
  heroEyebrow: text(80).optional().default(""),
  heroHeading: requiredText("Hero heading", 4, 140),
  heroDescription: text(400).optional().default(""),
  heroMediaUrl: optionalUrl,
  phone: z
    .string()
    .trim()
    .max(30)
    .refine((v) => v === "" || normalizeMobile(v) !== null, { message: "Enter a valid phone number" })
    .optional()
    .default(""),
  email: z
    .string()
    .trim()
    .max(120)
    .refine((v) => v === "" || z.string().email().safeParse(v).success, { message: "Enter a valid email" })
    .optional()
    .default(""),
  address: text(400).optional().default(""),
  mapUrl: optionalUrl,
  footerDescription: text(400).optional().default(""),
  seoTitle: text(70).optional().default(""),
  seoDescription: text(170).optional().default(""),
  city: text(60).optional().default(""),
  // Accepts the bare code or the whole <meta name="google-site-verification" content="…"> tag.
  googleVerification: z
    .string()
    .trim()
    .max(400)
    .optional()
    .default("")
    .transform((v) => (v.match(/content=["']([^"']+)["']/)?.[1] ?? v).replace(/[^A-Za-z0-9_-]/g, "").slice(0, 120)),
  popupEnabled: z.boolean().default(true),
  popupDelaySeconds: z.coerce.number().int().min(0).max(120).default(8),
});

/** Turn a ZodError into `{ field: message }` for forms. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
