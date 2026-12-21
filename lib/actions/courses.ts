"use server";
import type { ActionResult } from "@/types";
import { updateTag } from "next/cache";
import { courseSchema } from "@/lib/validation";
import { destroyAsset, isOwnCloudinaryUrl } from "@/lib/cloudinary";
import { TAGS } from "@/lib/data/public";
import { slugify } from "@/lib/utils";
import { Course } from "@/models/Course";
import { adminAction, assertId, assertIds, parse } from "./_helpers";

export async function saveCourse(id: string | null, input: unknown) {
  return adminAction(async (): Promise<ActionResult> => {
    const data = parse(courseSchema, input);
    if (!isOwnCloudinaryUrl(data.imageUrl)) return { ok: false, error: "Please upload the image using the uploader." };
    const slug = data.slug || slugify(data.title);
    if (!slug) return { ok: false, error: "Course name is required.", fieldErrors: { title: "Required" } };
    const payload = { ...data, slug, highlights: data.highlights.filter(Boolean) };

    if (id) {
      const existing = await Course.findById(assertId(id));
      if (!existing) return { ok: false, error: "Course not found." };
      if (existing.imagePublicId && existing.imagePublicId !== payload.imagePublicId) {
        await destroyAsset(existing.imagePublicId, "image");
      }
      existing.set(payload);
      await existing.save();
    } else {
      const last = await Course.findOne().sort({ order: -1 }).select("order").lean();
      await Course.create({ ...payload, order: (last?.order ?? -1) + 1 });
    }
    updateTag(TAGS.courses);
    return { ok: true, message: id ? "Course updated" : "Course added" };
  });
}

export async function toggleCourse(id: string, active: boolean) {
  return adminAction(async (): Promise<ActionResult> => {
    await Course.updateOne({ _id: assertId(id) }, { $set: { active: Boolean(active) } });
    updateTag(TAGS.courses);
    return { ok: true, message: active ? "Course is now visible" : "Course hidden" };
  });
}

export async function deleteCourse(id: string) {
  return adminAction(async (): Promise<ActionResult> => {
    const doc = await Course.findByIdAndDelete(assertId(id)).lean();
    if (doc?.imagePublicId) await destroyAsset(doc.imagePublicId, "image");
    updateTag(TAGS.courses);
    return { ok: true, message: "Course deleted" };
  });
}

export async function reorderCourses(ids: string[]) {
  return adminAction(async (): Promise<ActionResult> => {
    const oids = assertIds(ids);
    await Course.bulkWrite(oids.map((_id, order) => ({ updateOne: { filter: { _id }, update: { $set: { order } } } })));
    updateTag(TAGS.courses);
    return { ok: true, message: "Order saved" };
  });
}
