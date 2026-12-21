"use server";
import type { ActionResult } from "@/types";
import { refresh } from "next/cache";
import { registrationUpdateSchema } from "@/lib/validation";
import { destroyAadhaarIfUnused, destroyPhotoIfUnused, profileFromRegistration, removeStudent } from "@/lib/student-records";
import type { HydratedDocument } from "mongoose";
import { Registration, type RegistrationDoc } from "@/models/Registration";
import { Student } from "@/models/Student";
import { StudentReview } from "@/models/StudentReview";
import { adminAction, assertId, parse } from "./_helpers";

export async function updateRegistration(id: string, input: unknown) {
  return adminAction(async (): Promise<ActionResult> => {
    const data = parse(registrationUpdateSchema, input);
    // "Enrolled" always means "is a student": create or link the Student record too.
    if (data.status === "enrolled") {
      const reg = await Registration.findById(assertId(id)).select("+aadhaarEnc");
      if (!reg) return { ok: false, error: "Registration not found." };
      if (data.notes !== undefined) reg.notes = data.notes;
      const result = await enrollDoc(reg);
      refresh();
      return result;
    }
    // Leaving "Enrolled" (back to New, or Rejected): the student it created is removed.
    let removed = false;
    if (data.status) {
      const reg = await Registration.findById(assertId(id)).select("status student").lean();
      if (!reg) return { ok: false, error: "Registration not found." };
      if (reg.student && data.status !== reg.status) {
        await removeStudent(reg.student);
        removed = true;
      }
    }
    const $set: Record<string, unknown> = {};
    if (data.status) $set.status = data.status;
    if (data.notes !== undefined) $set.notes = data.notes;
    await Registration.updateOne({ _id: assertId(id) }, { $set });
    refresh();
    return { ok: true, message: removed ? "Status changed – removed from Students" : "Registration updated" };
  });
}

/** Creates (or links) a Student record from a registration and marks it enrolled. */
export async function enrollRegistration(id: string) {
  return adminAction(async (): Promise<ActionResult> => {
    const reg = await Registration.findById(assertId(id)).select("+aadhaarEnc");
    if (!reg) return { ok: false, error: "Registration not found." };
    const result = await enrollDoc(reg);
    refresh();
    return result;
  });
}


/** Creates the Student (or links the existing one with the same mobile) and marks the registration enrolled. */
async function enrollDoc(reg: HydratedDocument<RegistrationDoc>): Promise<ActionResult> {
  const profile = profileFromRegistration(reg);
  let student = await Student.findOne({ mobile: reg.mobile }).select("+aadhaarEnc");
  const linked = Boolean(student);
  if (student) {
    // Existing student with this mobile: fill in whatever admission details they're missing.
    const s = student;
    for (const [k, v] of Object.entries(profile) as [keyof typeof profile, unknown][]) {
      const cur = s.get(k);
      if ((cur === "" || cur == null) && v !== "" && v != null) s.set(k, v);
    }
    await s.save();
  } else {
    student = await Student.create({
      ...profile,
      joiningDate: new Date(),
      status: "active",
      notes: `Registration ${reg.registrationNo}`,
    });
    await StudentReview.updateMany({ mobile: reg.mobile, student: null }, { $set: { student: student._id } });
  }
  reg.set({ status: "enrolled", student: student._id, enrolledAt: reg.enrolledAt ?? new Date() });
  await reg.save();
  return {
    ok: true,
    message: linked ? "Enrolled – linked to the existing student with this mobile" : "Enrolled and added to Students",
  };
}

/** Deletes a registration and its files (the Aadhaar images are removed from Cloudinary). */
export async function deleteRegistration(id: string) {
  return adminAction(async (): Promise<ActionResult> => {
    const doc = await Registration.findByIdAndDelete(assertId(id)).lean();
    if (!doc) return { ok: true, message: "Registration deleted" };
    // The enrolled student may share these files: they're kept while a student uses them.
    await Promise.all([
      destroyAadhaarIfUnused(doc.aadhaarFront?.publicId),
      destroyAadhaarIfUnused(doc.aadhaarBack?.publicId),
      destroyPhotoIfUnused(doc.photo?.publicId),
    ]);
    refresh();
    return { ok: true, message: "Registration and its documents deleted" };
  });
}
