import { NextResponse, type NextRequest } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { reviewSubmissionSchema, fieldErrors } from "@/lib/validation";
import { clientIp, hashIp, rateLimit } from "@/lib/rate-limit";
import { looksLikeBot, verifyCaptcha } from "@/lib/captcha";
import { isSameOrigin, jsonError, readJson } from "@/lib/http";
import { cloudinaryEnabled, destroyAsset, verifyAsset } from "@/lib/cloudinary";
import { getActiveCourses } from "@/lib/data/public";
import { StudentReview } from "@/models/StudentReview";
import { Student } from "@/models/Student";

/**
 * Public review submission (single shared link, no login).
 * Reviews are always saved as "pending" and never published automatically.
 */
export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return jsonError("Forbidden", 403);
  if (!cloudinaryEnabled()) return jsonError("Video uploads are not available right now.", 503);

  const ip = await clientIp();
  const limit = rateLimit(`review:${ip}`, 3, 60 * 60_000);
  if (!limit.ok) return jsonError("Too many submissions. Please try again later.", 429);

  const body = await readJson(req);
  if (!body) return jsonError("Invalid request");

  const parsed = reviewSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Please check the highlighted fields.", 400, { fieldErrors: fieldErrors(parsed.error) });
  }
  const input = parsed.data;

  if (looksLikeBot(input)) return NextResponse.json({ ok: true });
  if (!(await verifyCaptcha(input.turnstileToken, ip))) {
    return jsonError("Verification failed. Please complete the check and try again.");
  }

  const courses = await getActiveCourses();
  const course = courses.find((c) => c.slug === input.courseSlug);
  if (!course) return jsonError("Please choose a course.", 400, { fieldErrors: { courseSlug: "Select a course" } });

  try {
    await connectDB();

    // One open (pending) review per mobile number prevents accidental duplicates.
    const existing = await StudentReview.findOne({ mobile: input.mobile, status: "pending" }).select("_id").lean();
    if (existing) {
      return jsonError(
        "We already have a review from this mobile number waiting for approval. Thank you!",
        409,
      );
    }
    // A video can only ever belong to one review.
    const reused = await StudentReview.exists({ "video.publicId": input.video.publicId });
    if (reused) return jsonError("This video was already submitted. Please upload it again.", 409);

    const video = await verifyAsset(input.video.publicId, "review-video");
    if (!video.ok) return jsonError(video.error, 400, { fieldErrors: { video: video.error } });

    let photo = null;
    if (input.photo?.publicId) {
      const p = await verifyAsset(input.photo.publicId, "review-photo");
      if (!p.ok) return jsonError(p.error, 400, { fieldErrors: { photo: p.error } });
      photo = p.asset;
    }

    const student = await Student.findOne({ mobile: input.mobile }).select("_id").lean();

    await StudentReview.create({
      name: input.name,
      mobile: input.mobile,
      courseSlug: course.slug,
      courseTitle: course.title,
      previousSkillLevel: input.previousSkillLevel,
      currentSkillLevel: input.currentSkillLevel,
      feedback: input.feedback,
      video: video.asset,
      photo,
      status: "pending",
      consentToPublish: true,
      consentAt: new Date(),
      student: student?._id ?? null,
      source: "public-form",
      ipHash: hashIp(ip),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/reviews]", err);
    // Avoid orphaned uploads if the database write failed.
    await destroyAsset(input.video.publicId, "video");
    if (input.photo?.publicId) await destroyAsset(input.photo.publicId, "image");
    return jsonError("We couldn't save your review right now. Please try again shortly.", 503);
  }
}
