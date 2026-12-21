"use server";
import type { ActionResult } from "@/types";
import { updateTag } from "next/cache";
import { z } from "zod";
import { adminReviewSchema } from "@/lib/validation";
import { REVIEW_STATUSES } from "@/lib/constants";
import { destroyAsset, verifyAsset } from "@/lib/cloudinary";
import { TAGS } from "@/lib/data/public";
import { Course } from "@/models/Course";
import { Student } from "@/models/Student";
import { StudentReview } from "@/models/StudentReview";
import { adminAction, assertId, assertIds, parse } from "./_helpers";

/** Position for a newly approved review: before every other approved one (first on the homepage). */
async function topOrder() {
  const first = await StudentReview.findOne({ status: "approved" }).sort({ order: 1 }).select("order").lean();
  return (first?.order ?? 0) - 1;
}

export async function setReviewStatus(id: string, status: string) {
  return adminAction(async (): Promise<ActionResult> => {
    const s = z.enum(REVIEW_STATUSES).parse(status);
    const review = await StudentReview.findById(assertId(id));
    if (!review) return { ok: false, error: "Review not found." };
    if (s === "approved" && !review.consentToPublish) {
      return { ok: false, error: "This student has not consented to publishing. Edit the review to record consent first." };
    }
    if (s === "approved" && review.status !== "approved") review.order = await topOrder();
    review.status = s;
    review.reviewedAt = new Date();
    if (s !== "approved") review.featured = false;
    await review.save();
    updateTag(TAGS.reviews);
    return { ok: true, message: `Review ${s}` };
  });
}

export async function toggleReviewFeatured(id: string, featured: boolean) {
  return adminAction(async (): Promise<ActionResult> => {
    const review = await StudentReview.findById(assertId(id));
    if (!review) return { ok: false, error: "Review not found." };
    if (featured && review.status !== "approved") return { ok: false, error: "Approve the review before featuring it." };
    review.featured = Boolean(featured);
    await review.save();
    updateTag(TAGS.reviews);
    return { ok: true, message: featured ? "Review featured" : "Review unfeatured" };
  });
}

export async function saveReview(id: string | null, input: unknown) {
  return adminAction(async (): Promise<ActionResult> => {
    const data = parse(adminReviewSchema, input);
    const course = await Course.findOne({ slug: data.courseSlug }).select("slug title").lean();
    const courseTitle = course?.title ?? data.courseSlug.replace(/-/g, " ");

    const review = id ? await StudentReview.findById(assertId(id)) : new StudentReview({ source: "admin" });
    if (!review) return { ok: false, error: "Review not found." };

    if (data.status === "approved" && !data.consentToPublish) {
      return {
        ok: false,
        error: "Consent to publish is required before approving.",
        fieldErrors: { consentToPublish: "Required to approve" },
      };
    }

    // Video replacement
    if (data.videoPublicId && data.videoPublicId !== review.video?.publicId) {
      const v = await verifyAsset(data.videoPublicId, "admin-video");
      if (!v.ok) return { ok: false, error: v.error, fieldErrors: { video: v.error } };
      if (review.video?.publicId) await destroyAsset(review.video.publicId, "video");
      review.set("video", v.asset);
    }
    // Photo replacement / removal
    if (data.removePhoto && review.photo?.publicId) {
      await destroyAsset(review.photo.publicId, "image");
      review.set("photo", null);
    } else if (data.photoPublicId && data.photoPublicId !== review.photo?.publicId) {
      const kind = data.photoPublicId.includes("/reviews/photos/") ? "review-photo" : "admin-image";
      const p = await verifyAsset(data.photoPublicId, kind);
      if (!p.ok) return { ok: false, error: p.error, fieldErrors: { photo: p.error } };
      if (review.photo?.publicId) await destroyAsset(review.photo.publicId, "image");
      review.set("photo", p.asset);
    }

    const wasConsented = review.consentToPublish;
    const student = await Student.findOne({ mobile: data.mobile }).select("_id").lean();
    review.set({
      name: data.name,
      mobile: data.mobile,
      courseSlug: data.courseSlug,
      courseTitle,
      previousSkillLevel: data.previousSkillLevel,
      currentSkillLevel: data.currentSkillLevel,
      feedback: data.feedback,
      status: data.status,
      featured: data.status === "approved" ? data.featured : false,
      consentToPublish: data.consentToPublish,
      showMobile: data.showMobile,
      student: student?._id ?? review.student ?? null,
    });
    if (data.consentToPublish && !wasConsented) review.consentAt = new Date();
    if (review.isModified("status")) {
      review.reviewedAt = new Date();
      if (review.status === "approved") review.order = await topOrder();
    }
    await review.save();
    updateTag(TAGS.reviews);
    return { ok: true, message: id ? "Review updated" : "Review added" };
  });
}

export async function deleteReview(id: string) {
  return adminAction(async (): Promise<ActionResult> => {
    const doc = await StudentReview.findByIdAndDelete(assertId(id)).lean();
    if (doc?.video?.publicId) await destroyAsset(doc.video.publicId, "video");
    if (doc?.photo?.publicId) await destroyAsset(doc.photo.publicId, "image");
    updateTag(TAGS.reviews);
    return { ok: true, message: "Review deleted" };
  });
}

export async function reorderReviews(ids: string[]) {
  return adminAction(async (): Promise<ActionResult> => {
    const oids = assertIds(ids);
    await StudentReview.bulkWrite(
      oids.map((_id, order) => ({ updateOne: { filter: { _id }, update: { $set: { order } } } })),
    );
    updateTag(TAGS.reviews);
    return { ok: true, message: "Order saved" };
  });
}
