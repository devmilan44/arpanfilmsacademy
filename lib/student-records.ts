import "server-only";
import type { Types } from "mongoose";
import { destroyAsset } from "@/lib/cloudinary";
import { Registration } from "@/models/Registration";
import { Student } from "@/models/Student";
import { StudentReview } from "@/models/StudentReview";

/*
 * Registrations and students share files: on enrolment the student gets the
 * registration's photo and Aadhaar images. A file is only deleted from
 * Cloudinary once no registration and no student refers to it any more.
 */

/** Deletes a photo (public image) unless a registration or student still uses it. */
export async function destroyPhotoIfUnused(publicId: string | null | undefined) {
  if (!publicId) return;
  const used =
    (await Registration.exists({ "photo.publicId": publicId })) || (await Student.exists({ photoPublicId: publicId }));
  if (!used) await destroyAsset(publicId, "image");
}

/** Deletes a private Aadhaar image unless a registration or student still uses it. */
export async function destroyAadhaarIfUnused(publicId: string | null | undefined) {
  if (!publicId) return;
  const q = { $or: [{ "aadhaarFront.publicId": publicId }, { "aadhaarBack.publicId": publicId }] };
  const used = (await Registration.exists(q)) || (await Student.exists(q));
  if (!used) await destroyAsset(publicId, "image", "private");
}

/** True when a registration or student uses this Aadhaar image (so it's an already-verified file). */
export async function isKnownAadhaar(publicId: string) {
  const q = { $or: [{ "aadhaarFront.publicId": publicId }, { "aadhaarBack.publicId": publicId }] };
  return Boolean((await Registration.exists(q)) || (await Student.exists(q)));
}

/**
 * Deletes a student record and the files nothing else uses. Reviews are kept
 * (unlinked); registrations are unlinked and lose their "enrolled" status.
 */
export async function removeStudent(oid: Types.ObjectId) {
  const doc = await Student.findByIdAndDelete(oid).lean();
  await StudentReview.updateMany({ student: oid }, { $set: { student: null } });
  await Registration.updateMany(
    { student: oid, status: "enrolled" },
    { $set: { student: null, enrolledAt: null, status: "new" } },
  );
  await Registration.updateMany({ student: oid }, { $set: { student: null, enrolledAt: null } });
  if (!doc) return;
  await Promise.all([
    destroyPhotoIfUnused(doc.photoPublicId),
    destroyAadhaarIfUnused(doc.aadhaarFront?.publicId),
    destroyAadhaarIfUnused(doc.aadhaarBack?.publicId),
  ]);
}

/** The student fields an admission form fills in. */
export function profileFromRegistration(reg: {
  name: string;
  mobile: string;
  email?: string | null;
  photo?: { url?: string | null; publicId?: string | null } | null;
  courseSlug: string;
  guardianName?: string | null;
  dob?: Date | null;
  gender?: string | null;
  qualification?: string | null;
  alternateMobile?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  batchTime?: string | null;
  software?: string | null;
  experience?: string | null;
  laptop?: string | null;
  heardFrom?: string | null;
  aadhaarLast4?: string | null;
  aadhaarEnc?: string | null;
  aadhaarFront?: { publicId: string } | null;
  aadhaarBack?: { publicId: string } | null;
  aadhaarSource?: string | null;
}) {
  return {
    name: reg.name,
    mobile: reg.mobile,
    email: reg.email ?? "",
    photoUrl: reg.photo?.url ?? "",
    photoPublicId: reg.photo?.publicId ?? "",
    courseSlug: reg.courseSlug,
    guardianName: reg.guardianName ?? "",
    dob: reg.dob ?? null,
    gender: reg.gender ?? "",
    qualification: reg.qualification ?? "",
    alternateMobile: reg.alternateMobile ?? "",
    address: reg.address ?? "",
    city: reg.city ?? "",
    state: reg.state ?? "",
    pincode: reg.pincode ?? "",
    batchTime: reg.batchTime ?? "",
    software: reg.software ?? "",
    experience: reg.experience ?? "",
    laptop: reg.laptop ?? "",
    heardFrom: reg.heardFrom ?? "",
    aadhaarLast4: reg.aadhaarLast4 ?? "",
    aadhaarEnc: reg.aadhaarEnc ?? "",
    aadhaarFront: reg.aadhaarFront?.publicId ? { publicId: reg.aadhaarFront.publicId } : null,
    aadhaarBack: reg.aadhaarBack?.publicId ? { publicId: reg.aadhaarBack.publicId } : null,
    aadhaarSource: (reg.aadhaarSource === "e-aadhaar" ? "e-aadhaar" : "photos") as "photos" | "e-aadhaar",
  };
}
