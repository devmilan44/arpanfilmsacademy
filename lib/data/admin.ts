import "server-only";
import { connectDB } from "@/lib/mongodb";
import { requireAdminPage } from "@/lib/auth";
import { escapeRegex } from "@/lib/utils";
import { loadFullAadhaar } from "@/lib/aadhaar-full";
import {
  INQUIRY_STATUSES,
  REGISTRATION_STATUSES,
  REVIEW_STATUSES,
  type InquiryStatus,
  type RegistrationStatus,
  type ReviewStatus,
} from "@/lib/constants";
import { Course } from "@/models/Course";
import { Inquiry } from "@/models/Inquiry";
import { InstagramReel } from "@/models/InstagramReel";
import { Registration } from "@/models/Registration";
import { Student } from "@/models/Student";
import { StudentReview } from "@/models/StudentReview";
import { WebsiteSettings } from "@/models/WebsiteSettings";
import { toAdminReview, toCourse, toInquiry, toReel, toRegistration, toSettings, toStudent } from "./mappers";
import type { StudentDTO } from "@/types";

/** Uncached admin read models. Every function re-checks the admin session. */

export async function getDashboardData() {
  await requireAdminPage();
  await connectDB();
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - 13);

  const [
    totalStudents,
    totalInquiries,
    newInquiries,
    approvedReviews,
    pendingReviews,
    totalReels,
    newRegistrations,
    daily,
    byCourse,
    byStatus,
    recentInquiries,
    recentReviews,
  ] = await Promise.all([
    Student.countDocuments(),
    Inquiry.countDocuments(),
    Inquiry.countDocuments({ status: "new" }),
    StudentReview.countDocuments({ status: "approved" }),
    StudentReview.countDocuments({ status: "pending" }),
    InstagramReel.countDocuments(),
    Registration.countDocuments({ status: "new" }),
    Inquiry.aggregate<{ _id: string; count: number }>([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "Asia/Kolkata" } },
          count: { $sum: 1 },
        },
      },
    ]),
    Inquiry.aggregate<{ _id: string; title: string; count: number }>([
      { $group: { _id: "$courseSlug", title: { $last: "$courseTitle" }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Inquiry.aggregate<{ _id: InquiryStatus; count: number }>([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Inquiry.find().sort({ createdAt: -1 }).limit(5).lean(),
    StudentReview.find({ status: "pending" }).sort({ createdAt: -1 }).limit(5).lean(),
  ]);

  const dailyMap = new Map(daily.map((d) => [d._id, d.count]));
  const series: { date: string; count: number }[] = [];
  for (let i = 0; i < 14; i++) {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    const key = d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    series.push({ date: key, count: dailyMap.get(key) ?? 0 });
  }

  return {
    stats: { totalStudents, totalInquiries, newInquiries, approvedReviews, pendingReviews, totalReels, newRegistrations },
    series,
    byCourse: byCourse.map((c) => ({ slug: c._id, title: c.title, count: c.count })),
    byStatus: INQUIRY_STATUSES.map((s) => ({ status: s, count: byStatus.find((b) => b._id === s)?.count ?? 0 })),
    recentInquiries: recentInquiries.map(toInquiry),
    recentReviews: recentReviews.map(toAdminReview),
  };
}

export async function getAllCourses() {
  await requireAdminPage();
  await connectDB();
  const docs = await Course.find().sort({ order: 1, createdAt: 1 }).lean();
  return docs.map(toCourse);
}

export async function getAllReels() {
  await requireAdminPage();
  await connectDB();
  const docs = await InstagramReel.find().sort({ order: 1, createdAt: -1 }).lean();
  return docs.map(toReel);
}

export async function getReviews(status?: string) {
  await requireAdminPage();
  await connectDB();
  const filter: Record<string, unknown> = {};
  if (status && (REVIEW_STATUSES as readonly string[]).includes(status)) filter.status = status as ReviewStatus;
  const [docs, counts] = await Promise.all([
    // Approved = the homepage order (drag to change). Every other list: newest first.
    StudentReview.find(filter)
      .sort(filter.status === "approved" ? { order: 1, createdAt: -1 } : { createdAt: -1 })
      .limit(500)
      .lean(),
    StudentReview.aggregate<{ _id: ReviewStatus; count: number }>([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
  ]);
  return {
    reviews: docs.map(toAdminReview),
    counts: Object.fromEntries(REVIEW_STATUSES.map((s) => [s, counts.find((c) => c._id === s)?.count ?? 0])) as Record<
      ReviewStatus,
      number
    >,
  };
}

export const INQUIRY_PAGE_SIZE = 25;

export async function getInquiries(opts: { q?: string; course?: string; status?: string; page?: number }) {
  await requireAdminPage();
  await connectDB();
  const filter: Record<string, unknown> = {};
  if (opts.course) filter.courseSlug = opts.course;
  if (opts.status && (INQUIRY_STATUSES as readonly string[]).includes(opts.status)) filter.status = opts.status;
  const q = (opts.q ?? "").trim().slice(0, 60);
  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    const digits = q.replace(/\D/g, "");
    filter.$or = [{ name: rx }, ...(digits.length >= 3 ? [{ mobile: new RegExp(escapeRegex(digits)) }] : [])];
  }
  const page = Math.max(1, Math.floor(opts.page ?? 1));
  const [docs, total] = await Promise.all([
    Inquiry.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * INQUIRY_PAGE_SIZE)
      .limit(INQUIRY_PAGE_SIZE)
      .lean(),
    Inquiry.countDocuments(filter),
  ]);
  return { inquiries: docs.map(toInquiry), total, page, pages: Math.max(1, Math.ceil(total / INQUIRY_PAGE_SIZE)) };
}

export async function getRegistrations(opts: { q?: string; course?: string; status?: string; page?: number }) {
  await requireAdminPage();
  await connectDB();
  const filter: Record<string, unknown> = {};
  if (opts.course) filter.courseSlug = opts.course;
  if (opts.status && (REGISTRATION_STATUSES as readonly string[]).includes(opts.status)) filter.status = opts.status;
  const q = (opts.q ?? "").trim().slice(0, 60);
  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    const digits = q.replace(/\D/g, "");
    filter.$or = [
      { name: rx },
      { registrationNo: rx },
      ...(digits.length >= 3 ? [{ mobile: new RegExp(escapeRegex(digits)) }] : []),
    ];
  }
  const page = Math.max(1, Math.floor(opts.page ?? 1));
  const [docs, total, counts] = await Promise.all([
    Registration.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * INQUIRY_PAGE_SIZE)
      .limit(INQUIRY_PAGE_SIZE)
      .select("+aadhaarEnc") // only turned into a yes/no flag, never sent to the browser
      .lean(),
    Registration.countDocuments(filter),
    Registration.aggregate<{ _id: RegistrationStatus; count: number }>([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
  ]);
  return {
    registrations: docs.map(toRegistration),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / INQUIRY_PAGE_SIZE)),
    counts: Object.fromEntries(
      REGISTRATION_STATUSES.map((s) => [s, counts.find((c) => c._id === s)?.count ?? 0]),
    ) as Record<RegistrationStatus, number>,
  };
}

export async function getRegistration(id: string) {
  await requireAdminPage();
  await connectDB();
  if (!/^[a-f0-9]{24}$/i.test(id)) return null;
  const doc = await Registration.findById(id).select("+aadhaarEnc").lean();
  return doc ? toRegistration(doc) : null;
}

/** The full Aadhaar number for a signed-in admin (print pages), or "" if only the last 4 digits are stored. */
export async function getFullAadhaar(kind: "student" | "registration", id: string): Promise<string> {
  await requireAdminPage();
  await connectDB();
  return loadFullAadhaar(kind, id);
}

/** One student with the registration they were enrolled from (for the printable form). */
export async function getStudent(id: string) {
  await requireAdminPage();
  await connectDB();
  if (!/^[a-f0-9]{24}$/i.test(id)) return null;
  const doc = await Student.findById(id).select("+aadhaarEnc").lean();
  if (!doc) return null;
  const reg = await Registration.findOne({ student: doc._id }).sort({ createdAt: -1 }).select("+aadhaarEnc").lean();
  return toStudent(doc, null, reg);
}

export async function getStudents(opts: { q?: string; course?: string; status?: string }) {
  await requireAdminPage();
  await connectDB();
  const filter: Record<string, unknown> = {};
  if (opts.course) filter.courseSlug = opts.course;
  if (opts.status) filter.status = opts.status;
  const q = (opts.q ?? "").trim().slice(0, 60);
  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    const digits = q.replace(/\D/g, "");
    filter.$or = [{ name: rx }, ...(digits.length >= 3 ? [{ mobile: new RegExp(escapeRegex(digits)) }] : [])];
  }
  const docs = await Student.find(filter).sort({ createdAt: -1 }).limit(500).select("+aadhaarEnc").lean();

  // Link each student to their most recent review by student ref or matching mobile.
  const ids = docs.map((d) => d._id);
  const mobiles = docs.map((d) => d.mobile);
  const reviews = await StudentReview.find({ $or: [{ student: { $in: ids } }, { mobile: { $in: mobiles } }] })
    .sort({ createdAt: -1 })
    .select("student mobile status createdAt")
    .lean();
  const byStudent = new Map<string, StudentDTO["review"]>();
  for (const r of reviews) {
    const owner = docs.find((d) => (r.student && String(r.student) === String(d._id)) || d.mobile === r.mobile);
    if (owner && !byStudent.has(String(owner._id))) {
      byStudent.set(String(owner._id), {
        id: String(r._id),
        status: r.status,
        createdAt: new Date(r.createdAt).toISOString(),
      });
    }
  }
  const regs = await Registration.find({ student: { $in: ids } })
    .sort({ createdAt: -1 })
    .select("+aadhaarEnc")
    .lean();
  const regByStudent = new Map<string, (typeof regs)[number]>();
  for (const r of regs) {
    const key = String(r.student);
    if (!regByStudent.has(key)) regByStudent.set(key, r);
  }
  return docs.map((d) =>
    toStudent(d, byStudent.get(String(d._id)) ?? null, regByStudent.get(String(d._id)) ?? null),
  );
}

export async function getAdminSettings() {
  await requireAdminPage();
  await connectDB();
  const doc = await WebsiteSettings.findOne({ key: "site" }).lean();
  return toSettings(doc);
}
