"use server";
import type { ActionResult } from "@/types";
import { refresh } from "next/cache";
import { studentSchema } from "@/lib/validation";
import { isOwnCloudinaryUrl, verifyAsset } from "@/lib/cloudinary";
import { aadhaarDigits } from "@/lib/aadhaar";
import { encryptAadhaar } from "@/lib/aadhaar-crypto";
import { destroyAadhaarIfUnused, destroyPhotoIfUnused, isKnownAadhaar, removeStudent } from "@/lib/student-records";
import { Student } from "@/models/Student";
import { StudentReview } from "@/models/StudentReview";
import { adminAction, assertId, parse } from "./_helpers";

type PrivateFile = { publicId: string; bytes?: number; format?: string; width?: number; height?: number };

/** An Aadhaar image reference from the form: already-known files are kept, new uploads are verified. */
async function resolveAadhaar(publicId: string): Promise<PrivateFile | null | "invalid"> {
  if (!publicId) return null;
  if (await isKnownAadhaar(publicId)) return { publicId };
  const v = await verifyAsset(publicId, "aadhaar");
  if (!v.ok) return "invalid";
  const { bytes, format, width, height } = v.asset;
  return { publicId, bytes, format, width, height };
}

export async function saveStudent(id: string | null, input: unknown) {
  return adminAction(async (): Promise<ActionResult> => {
    const data = parse(studentSchema, input);
    if (!isOwnCloudinaryUrl(data.photoUrl)) return { ok: false, error: "Please upload the photo using the uploader." };
    const joiningDate = data.joiningDate ? new Date(data.joiningDate) : undefined;
    if (joiningDate && Number.isNaN(joiningDate.getTime())) {
      return { ok: false, error: "Invalid joining date", fieldErrors: { joiningDate: "Invalid date" } };
    }

    const dup = await Student.findOne({ mobile: data.mobile }).select("_id").lean();
    if (dup && String(dup._id) !== id) {
      return { ok: false, error: "A student with this mobile number already exists.", fieldErrors: { mobile: "Already exists" } };
    }

    const existing = id ? await Student.findById(assertId(id)) : null;
    if (id && !existing) return { ok: false, error: "Student not found." };

    const aadhaarLast4 = data.aadhaarNumber ? aadhaarDigits(data.aadhaarNumber).slice(-4) : (existing?.aadhaarLast4 ?? "");
    if (!aadhaarLast4) {
      return { ok: false, error: "Please check the highlighted fields.", fieldErrors: { aadhaarNumber: "Enter the Aadhaar number" } };
    }

    const front = await resolveAadhaar(data.aadhaarFrontId);
    const back = data.aadhaarSource === "e-aadhaar" ? null : await resolveAadhaar(data.aadhaarBackId);
    if (front === "invalid" || back === "invalid") {
      return { ok: false, error: "An Aadhaar image could not be verified. Please upload it again." };
    }

    const {
      aadhaarNumber: _n,
      aadhaarFrontId: _f,
      aadhaarBackId: _b,
      dob,
      ...rest
    } = data;
    void _n;
    void _f;
    void _b;
    const payload = {
      ...rest,
      dob: new Date(`${dob}T00:00:00Z`),
      joiningDate: joiningDate ?? null,
      aadhaarLast4,
      // A newly typed number replaces the stored (encrypted) one; blank keeps it.
      ...(data.aadhaarNumber ? { aadhaarEnc: encryptAadhaar(aadhaarDigits(data.aadhaarNumber)) } : {}),
      aadhaarFront: front,
      aadhaarBack: back,
    };

    let studentId = id;
    if (existing) {
      const old = {
        photo: existing.photoPublicId,
        front: existing.aadhaarFront?.publicId,
        back: existing.aadhaarBack?.publicId,
      };
      existing.set(payload);
      await existing.save();
      // Files that were replaced or removed: delete them unless a registration still uses them.
      if (old.photo && old.photo !== payload.photoPublicId) await destroyPhotoIfUnused(old.photo);
      if (old.front && old.front !== front?.publicId) await destroyAadhaarIfUnused(old.front);
      if (old.back && old.back !== back?.publicId) await destroyAadhaarIfUnused(old.back);
    } else {
      const created = await Student.create(payload);
      studentId = String(created._id);
    }
    // Link any reviews submitted earlier with the same mobile number.
    await StudentReview.updateMany({ mobile: data.mobile, student: null }, { $set: { student: studentId } });
    refresh();
    return { ok: true, message: id ? "Student updated" : "Student added" };
  });
}

export async function deleteStudent(id: string) {
  return adminAction(async (): Promise<ActionResult> => {
    await removeStudent(assertId(id));
    refresh();
    return { ok: true, message: "Student deleted" };
  });
}
