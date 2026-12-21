import { DEFAULT_SETTINGS } from "@/lib/constants";
import type {
  AdminReviewDTO,
  CourseDTO,
  InquiryDTO,
  MediaDTO,
  PublicReviewDTO,
  ReelDTO,
  RegistrationDTO,
  SiteSettings,
  StudentDTO,
} from "@/types";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Lean = Record<string, any>;

const iso = (d: unknown) => (d ? new Date(d as string).toISOString() : "");

export function toSettings(doc: Lean | null | undefined): SiteSettings {
  const d = doc ?? {};
  const pick = <K extends keyof typeof DEFAULT_SETTINGS>(k: K) =>
    (d[k] === undefined || d[k] === null || d[k] === "" ? DEFAULT_SETTINGS[k] : d[k]) as (typeof DEFAULT_SETTINGS)[K];
  return {
    academyName: pick("academyName"),
    tagline: pick("tagline"),
    logoUrl: d.logoUrl ?? "",
    logoPublicId: d.logoPublicId ?? "",
    heroEyebrow: pick("heroEyebrow"),
    heroHeading: pick("heroHeading"),
    heroDescription: pick("heroDescription"),
    heroMediaUrl: d.heroMediaUrl ?? "",
    phone: d.phone ?? "",
    email: d.email ?? "",
    whatsapp: d.whatsapp ?? "",
    address: d.address ?? "",
    mapUrl: d.mapUrl ?? "",
    instagram: d.instagram ?? "",
    youtube: d.youtube ?? "",
    facebook: d.facebook ?? "",
    otherLinks: Array.isArray(d.otherLinks)
      ? d.otherLinks.map((l: Lean) => ({ label: String(l.label ?? ""), url: String(l.url ?? "") }))
      : [],
    footerDescription: pick("footerDescription"),
    seoTitle: d.seoTitle ?? "",
    seoDescription: d.seoDescription ?? "",
    city: d.city ?? "",
    googleVerification: d.googleVerification ?? "",
    popupEnabled: d.popupEnabled ?? DEFAULT_SETTINGS.popupEnabled,
    popupDelaySeconds: d.popupDelaySeconds ?? DEFAULT_SETTINGS.popupDelaySeconds,
  };
}

export function toCourse(d: Lean): CourseDTO {
  return {
    id: String(d._id ?? d.slug),
    slug: d.slug,
    title: d.title,
    tagline: d.tagline ?? "",
    description: d.description ?? "",
    highlights: Array.isArray(d.highlights) ? d.highlights.map(String) : [],
    duration: d.duration ?? "",
    imageUrl: d.imageUrl ?? "",
    imagePublicId: d.imagePublicId ?? "",
    active: d.active ?? true,
    order: d.order ?? 0,
    updatedAt: d.updatedAt ? new Date(d.updatedAt).toISOString() : "",
  };
}

export function toReel(d: Lean): ReelDTO {
  return {
    id: String(d._id),
    url: d.url,
    shortcode: d.shortcode,
    title: d.title ?? "",
    description: d.description ?? "",
    thumbnailUrl: d.thumbnailUrl ?? "",
    thumbnailPublicId: d.thumbnailPublicId ?? "",
    video: toMedia(d.video),
    active: Boolean(d.active),
    order: d.order ?? 0,
    createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : "",
  };
}

function toMedia(m: Lean | null | undefined): MediaDTO | null {
  if (!m || !m.url) return null;
  return {
    publicId: m.publicId ?? "",
    url: m.url,
    posterUrl: m.posterUrl ?? "",
    duration: m.duration ?? 0,
    width: m.width ?? 0,
    height: m.height ?? 0,
  };
}

export function toPublicReview(d: Lean): PublicReviewDTO {
  return {
    id: String(d._id),
    name: d.name,
    courseTitle: d.courseTitle,
    previousSkillLevel: d.previousSkillLevel,
    currentSkillLevel: d.currentSkillLevel,
    feedback: d.feedback ?? "",
    video: toMedia(d.video),
    photoUrl: d.photo?.url ?? "",
    featured: Boolean(d.featured),
    publicMobile: d.showMobile && d.mobile ? String(d.mobile) : "",
  };
}

export function toAdminReview(d: Lean): AdminReviewDTO {
  return {
    ...toPublicReview(d),
    mobile: d.mobile,
    courseSlug: d.courseSlug,
    status: d.status,
    order: d.order ?? 0,
    consentToPublish: Boolean(d.consentToPublish),
    showMobile: Boolean(d.showMobile),
    source: d.source ?? "public-form",
    createdAt: iso(d.createdAt),
    reviewedAt: d.reviewedAt ? iso(d.reviewedAt) : null,
    studentId: d.student ? String(d.student) : null,
    photoPublicId: d.photo?.publicId ?? "",
  };
}

export function toInquiry(d: Lean): InquiryDTO {
  return {
    id: String(d._id),
    name: d.name,
    mobile: d.mobile,
    courseSlug: d.courseSlug,
    courseTitle: d.courseTitle,
    preferredTime: d.preferredTime ?? "",
    demoSlot: d.demoSlot ?? "",
    software: d.software ?? "",
    message: d.message ?? "",
    status: d.status,
    notes: d.notes ?? "",
    source: d.source ?? "website",
    whatsappNotified: Boolean(d.whatsappNotified),
    createdAt: iso(d.createdAt),
  };
}

/**
 * `reg` is the registration the student was enrolled from: any admission detail
 * missing on the student (e.g. enrolled before these fields existed) is taken from it.
 */
export function toStudent(d: Lean, review: StudentDTO["review"] = null, reg: Lean | null = null): StudentDTO {
  const pick = (k: string) => String(d[k] || reg?.[k] || "");
  const own = Boolean(d.aadhaarFront?.publicId);
  const dob = d.dob ?? reg?.dob;
  return {
    id: String(d._id),
    name: d.name,
    mobile: d.mobile,
    email: pick("email"),
    photoUrl: d.photoUrl || reg?.photo?.url || "",
    photoPublicId: d.photoPublicId || reg?.photo?.publicId || "",
    courseSlug: pick("courseSlug"),
    joiningDate: d.joiningDate ? iso(d.joiningDate) : null,
    status: d.status,
    notes: d.notes ?? "",
    createdAt: iso(d.createdAt),
    guardianName: pick("guardianName"),
    dob: dob ? iso(dob).slice(0, 10) : "",
    gender: pick("gender"),
    qualification: pick("qualification"),
    alternateMobile: pick("alternateMobile"),
    address: pick("address"),
    city: pick("city"),
    state: pick("state"),
    pincode: pick("pincode"),
    batchTime: pick("batchTime"),
    software: pick("software"),
    experience: pick("experience"),
    laptop: pick("laptop"),
    heardFrom: pick("heardFrom"),
    aadhaarLast4: pick("aadhaarLast4"),
    hasFullAadhaar: Boolean(d.aadhaarEnc || (reg?.aadhaarEnc && (!d.aadhaarLast4 || d.aadhaarLast4 === reg.aadhaarLast4))),
    aadhaarSource: ((own ? d : reg)?.aadhaarSource ?? d.aadhaarSource) === "e-aadhaar" ? "e-aadhaar" : "photos",
    aadhaarFrontId: (own ? d.aadhaarFront?.publicId : reg?.aadhaarFront?.publicId) ?? "",
    aadhaarBackId: (own ? d.aadhaarBack?.publicId : reg?.aadhaarBack?.publicId) ?? "",
    review,
    registration: reg ? { id: String(reg._id), registrationNo: reg.registrationNo } : null,
  };
}

export function toRegistration(d: Lean): RegistrationDTO {
  return {
    id: String(d._id),
    registrationNo: d.registrationNo,
    status: d.status,
    name: d.name,
    guardianName: d.guardianName ?? "",
    dob: d.dob ? iso(d.dob).slice(0, 10) : "",
    gender: d.gender ?? "",
    qualification: d.qualification ?? "",
    photoUrl: d.photo?.url ?? "",
    mobile: d.mobile,
    alternateMobile: d.alternateMobile ?? "",
    email: d.email ?? "",
    address: d.address ?? "",
    city: d.city ?? "",
    state: d.state ?? "",
    pincode: d.pincode ?? "",
    courseSlug: d.courseSlug,
    courseTitle: d.courseTitle,
    batchTime: d.batchTime ?? "",
    software: d.software ?? "",
    experience: d.experience ?? "",
    laptop: d.laptop ?? "",
    heardFrom: d.heardFrom ?? "",
    aadhaarLast4: d.aadhaarLast4 ?? "",
    hasFullAadhaar: Boolean(d.aadhaarEnc),
    aadhaarSource: d.aadhaarSource === "e-aadhaar" ? "e-aadhaar" : "photos",
    hasAadhaarBack: Boolean(d.aadhaarBack?.publicId),
    notes: d.notes ?? "",
    studentId: d.student ? String(d.student) : null,
    enrolledAt: iso(d.enrolledAt),
    createdAt: iso(d.createdAt),
  };
}
