export const SKILL_LEVELS = [
  "Complete Beginner",
  "Basic",
  "Intermediate",
  "Advanced",
  "Professional",
] as const;
export type SkillLevel = (typeof SKILL_LEVELS)[number];

export const INQUIRY_STATUSES = ["new", "contacted", "converted", "not_interested"] as const;
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];
export const INQUIRY_STATUS_LABEL: Record<InquiryStatus, string> = {
  new: "New",
  contacted: "Contacted",
  converted: "Converted",
  not_interested: "Not Interested",
};

export const REVIEW_STATUSES = ["pending", "approved", "rejected"] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];
export const REVIEW_STATUS_LABEL: Record<ReviewStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
};

export const STUDENT_STATUSES = ["active", "completed", "paused", "dropped"] as const;
export type StudentStatus = (typeof STUDENT_STATUSES)[number];
export const STUDENT_STATUS_LABEL: Record<StudentStatus, string> = {
  active: "Active",
  completed: "Completed",
  paused: "On Hold",
  dropped: "Dropped",
};

export const REGISTRATION_STATUSES = ["new", "enrolled", "rejected"] as const;
export type RegistrationStatus = (typeof REGISTRATION_STATUSES)[number];
export const REGISTRATION_STATUS_LABEL: Record<RegistrationStatus, string> = {
  new: "New",
  enrolled: "Enrolled",
  rejected: "Rejected",
};

/** Student registration (admission) form options. */
export const GENDERS = ["Male", "Female", "Other"] as const;
export const QUALIFICATIONS = [
  "10th pass",
  "12th pass",
  "Diploma",
  "Graduate",
  "Post graduate",
  "Currently studying",
  "Other",
] as const;
export const LAPTOP_OPTIONS = ["Yes – Mac", "Yes – Windows", "No, not yet"] as const;
export const HEARD_FROM = ["Instagram", "YouTube", "Facebook", "Google", "Friend / family", "Other"] as const;
export const INDIAN_STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh",
  "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep",
  "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry",
  "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand",
  "West Bengal",
] as const;

/** Editing software taught at the academy (hero + inquiry form). */
export const EDITING_SOFTWARE = ["Apple Final Cut Pro", "Adobe Premiere Pro", "DaVinci Resolve"] as const;
export type EditingSoftware = (typeof EDITING_SOFTWARE)[number];

/** Regular class batches. */
export const TRAINING_TIMES = [
  "Morning (8 AM – 10 AM)",
  "Afternoon (4 PM – 6 PM)",
  "Evening (7 PM – 9 PM)",
] as const;

/** Demo classes run on Sundays only. */
export const DEMO_SLOTS = [
  "Sunday morning (10 AM – 12 PM)",
  "Sunday afternoon (2 PM – 4 PM)",
  "Sunday evening (5 PM – 7 PM)",
] as const;

/** Upload rules. Cloudinary's free plan caps a single video at 100 MB. */
export const UPLOAD_LIMITS = {
  /** What reaches Cloudinary (after in-browser compression). */
  videoMaxBytes: 100 * 1024 * 1024,
  /** What a user may pick — it's compressed below videoMaxBytes before upload. */
  videoSourceMaxBytes: 2 * 1024 * 1024 * 1024,
  videoMaxSeconds: 120,
  imageMaxBytes: 8 * 1024 * 1024,
  videoFormats: ["mp4", "mov", "webm", "m4v", "3gp", "mkv"],
  imageFormats: ["jpg", "jpeg", "png", "webp", "heic", "heif"],
  videoMime: [
    "video/mp4",
    "video/quicktime",
    "video/webm",
    "video/x-m4v",
    "video/3gpp",
    "video/x-matroska",
  ],
  imageMime: ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"],
} as const;

export type UploadKind =
  | "review-video"
  | "review-photo"
  | "admin-image"
  | "admin-video"
  | "reel-video"
  | "registration-photo"
  | "aadhaar";

export const isVideoKind = (k: UploadKind) => k === "review-video" || k === "admin-video" || k === "reel-video";

/** Reels can be up to 3 minutes on Instagram; testimonials stay at 2. */
export const REEL_VIDEO_MAX_SECONDS = 180;
export function videoMaxSecondsFor(kind: UploadKind) {
  return kind === "reel-video" ? REEL_VIDEO_MAX_SECONDS : UPLOAD_LIMITS.videoMaxSeconds;
}

export const SESSION_COOKIE = "afa_session";

/**
 * Default content used to seed the database and as a graceful fallback
 * when the database is not reachable (e.g. first build).
 */
export const DEFAULT_COURSES = [
  {
    slug: "wedding-film-editing",
    title: "Wedding Film Editing",
    tagline: "Craft emotional, cinematic wedding films",
    description:
      "Learn to turn hours of wedding footage into a moving cinematic film — from story selection and music sync to colour grading and final delivery.",
    highlights: [
      "Professional wedding film editing",
      "Cinematic storytelling",
      "Music synchronization",
      "Color grading",
      "Transitions and effects",
      "Professional editing workflow",
    ],
    duration: "",
    order: 0,
  },
  {
    slug: "youtube-story-editing",
    title: "YouTube Story Editing",
    tagline: "Edit stories that hold attention",
    description:
      "Master the pacing, sound and structure behind engaging YouTube videos and documentaries that keep audiences watching until the end.",
    highlights: [
      "YouTube video editing",
      "Documentary storytelling",
      "Audio editing",
      "Video sequencing",
      "Color correction",
      "Professional editing workflow",
    ],
    duration: "",
    order: 1,
  },
];

export const DEFAULT_SETTINGS = {
  academyName: "ARPAN FILMS ACADEMY",
  tagline: "Professional Video Editing Training",
  heroEyebrow: "Professional Video Editing Academy",
  heroHeading: "Turn Your Creativity Into Cinematic Stories.",
  heroDescription:
    "Learn professional Wedding Film and YouTube Story Editing through practical, hands-on training at ARPAN FILMS ACADEMY.",
  heroMediaUrl: "",
  footerDescription:
    "A practical, hands-on video editing academy for future wedding filmmakers and YouTube story editors.",
  phone: "",
  email: "",
  whatsapp: "",
  address: "",
  mapUrl: "",
  instagram: "",
  youtube: "",
  facebook: "",
  otherLinks: [] as { label: string; url: string }[],
  seoTitle: "",
  seoDescription: "",
  city: "",
  googleVerification: "",
  popupEnabled: true,
  popupDelaySeconds: 8,
};
