import type { InquiryStatus, RegistrationStatus, ReviewStatus, SkillLevel, StudentStatus } from "@/lib/constants";

/** Serializable shapes passed from the server to components. */

export type SiteSettings = {
  academyName: string;
  tagline: string;
  logoUrl: string;
  logoPublicId: string;
  heroEyebrow: string;
  heroHeading: string;
  heroDescription: string;
  heroMediaUrl: string;
  phone: string;
  email: string;
  whatsapp: string;
  address: string;
  mapUrl: string;
  instagram: string;
  youtube: string;
  facebook: string;
  otherLinks: { label: string; url: string }[];
  footerDescription: string;
  seoTitle: string;
  seoDescription: string;
  city: string;
  googleVerification: string;
  popupEnabled: boolean;
  popupDelaySeconds: number;
};

export type CourseDTO = {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  highlights: string[];
  duration: string;
  imageUrl: string;
  imagePublicId: string;
  active: boolean;
  order: number;
  /** ISO date of the last edit; "" for built-in defaults. */
  updatedAt: string;
};

export type CourseOption = { slug: string; title: string };

export type ReelDTO = {
  id: string;
  url: string;
  shortcode: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  thumbnailPublicId: string;
  video: MediaDTO | null;
  active: boolean;
  order: number;
  /** ISO date; "" when unknown. */
  createdAt: string;
};

export type MediaDTO = {
  publicId: string;
  url: string;
  posterUrl: string;
  duration: number;
  width: number;
  height: number;
};

export type PublicReviewDTO = {
  id: string;
  name: string;
  courseTitle: string;
  previousSkillLevel: SkillLevel;
  currentSkillLevel: SkillLevel;
  feedback: string;
  video: MediaDTO | null;
  photoUrl: string;
  /** The student's mobile, only when they agreed to show it publicly; otherwise "". */
  publicMobile: string;
  featured: boolean;
};

export type AdminReviewDTO = PublicReviewDTO & {
  mobile: string;
  courseSlug: string;
  status: ReviewStatus;
  order: number;
  consentToPublish: boolean;
  showMobile: boolean;
  source: "public-form" | "admin";
  createdAt: string;
  reviewedAt: string | null;
  studentId: string | null;
  photoPublicId: string;
};

export type InquiryDTO = {
  id: string;
  name: string;
  mobile: string;
  courseSlug: string;
  courseTitle: string;
  preferredTime: string;
  demoSlot: string;
  software: string;
  message: string;
  status: InquiryStatus;
  notes: string;
  source: string;
  whatsappNotified: boolean;
  createdAt: string;
};

export type StudentDTO = {
  id: string;
  name: string;
  mobile: string;
  email: string;
  photoUrl: string;
  photoPublicId: string;
  courseSlug: string;
  joiningDate: string | null;
  status: StudentStatus;
  notes: string;
  createdAt: string;
  guardianName: string;
  /** "YYYY-MM-DD" or "" */
  dob: string;
  gender: string;
  qualification: string;
  alternateMobile: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  batchTime: string;
  software: string;
  experience: string;
  laptop: string;
  heardFrom: string;
  aadhaarLast4: string;
  /** The full number is stored (encrypted) and can be revealed by an admin. */
  hasFullAadhaar: boolean;
  aadhaarSource: "photos" | "e-aadhaar";
  /** Cloudinary ids of the private Aadhaar images ("" = none). Admin-only. */
  aadhaarFrontId: string;
  aadhaarBackId: string;
  review: { id: string; status: ReviewStatus; createdAt: string } | null;
  /** The admission form this student was enrolled from, if any. */
  registration: { id: string; registrationNo: string } | null;
};

export type ActionResult =
  | { ok: true; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export type RegistrationDTO = {
  id: string;
  registrationNo: string;
  status: RegistrationStatus;
  name: string;
  guardianName: string;
  /** "YYYY-MM-DD" */
  dob: string;
  gender: string;
  qualification: string;
  photoUrl: string;
  mobile: string;
  alternateMobile: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  courseSlug: string;
  courseTitle: string;
  batchTime: string;
  software: string;
  experience: string;
  laptop: string;
  heardFrom: string;
  aadhaarLast4: string;
  /** The full number is stored (encrypted) and can be revealed by an admin. */
  hasFullAadhaar: boolean;
  aadhaarSource: "photos" | "e-aadhaar";
  hasAadhaarBack: boolean;
  notes: string;
  studentId: string | null;
  enrolledAt: string;
  createdAt: string;
};
