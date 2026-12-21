import { NextResponse, type NextRequest } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { registrationSchema, fieldErrors } from "@/lib/validation";
import { clientIp, hashIp, rateLimit } from "@/lib/rate-limit";
import { looksLikeBot, verifyCaptcha } from "@/lib/captcha";
import { isSameOrigin, jsonError, readJson } from "@/lib/http";
import { cloudinaryEnabled, destroyAsset, verifyAsset } from "@/lib/cloudinary";
import { aadhaarDigits } from "@/lib/aadhaar";
import { encryptAadhaar } from "@/lib/aadhaar-crypto";
import { getActiveCourses } from "@/lib/data/public";
import { Registration, nextRegistrationNo } from "@/models/Registration";

/**
 * Public student registration (admission) form.
 * Aadhaar card photos are stored as PRIVATE Cloudinary files; the Aadhaar number
 * is stored encrypted (AES-256-GCM) next to its last 4 digits.
 */
export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return jsonError("Forbidden", 403);
  if (!cloudinaryEnabled()) return jsonError("Registration is not available right now.", 503);

  const ip = await clientIp();
  const limit = rateLimit(`registration:${ip}`, 3, 60 * 60_000);
  if (!limit.ok) return jsonError("Too many submissions. Please try again later.", 429);

  const body = await readJson(req);
  if (!body) return jsonError("Invalid request");

  const parsed = registrationSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Please check the highlighted fields.", 400, { fieldErrors: fieldErrors(parsed.error) });
  }
  const input = parsed.data;

  if (looksLikeBot(input)) return NextResponse.json({ ok: true, registrationNo: "" });
  if (!(await verifyCaptcha(input.turnstileToken, ip))) {
    return jsonError("Verification failed. Please complete the check and try again.");
  }

  const courses = await getActiveCourses();
  const course = courses.find((c) => c.slug === input.courseSlug);
  if (!course) return jsonError("Please choose a course.", 400, { fieldErrors: { courseSlug: "Select a course" } });

  const uploads = [
    { publicId: input.photo.publicId, type: "upload" as const },
    { publicId: input.aadhaarFront.publicId, type: "private" as const },
    ...(input.aadhaarBack ? [{ publicId: input.aadhaarBack.publicId, type: "private" as const }] : []),
  ];
  const backId = input.aadhaarSource === "photos" ? (input.aadhaarBack?.publicId ?? "") : "";
  const aadhaarIds = [input.aadhaarFront.publicId, ...(backId ? [backId] : [])];
  const cleanup = () => Promise.all(uploads.map((u) => destroyAsset(u.publicId, "image", u.type)));

  if (backId && input.aadhaarFront.publicId === backId) {
    return jsonError("Please upload both sides of your Aadhaar card.", 400, {
      fieldErrors: { aadhaarBack: "Upload the back side" },
    });
  }

  try {
    await connectDB();

    const reused = await Registration.exists({
      $or: [
        { "photo.publicId": input.photo.publicId },
        { "aadhaarFront.publicId": { $in: aadhaarIds } },
        { "aadhaarBack.publicId": { $in: aadhaarIds } },
      ],
    });
    if (reused) return jsonError("These files were already submitted. Please upload them again.", 409);

    // One open registration per mobile number prevents accidental duplicates.
    const existing = await Registration.findOne({ mobile: input.mobile, status: "new" })
      .select("registrationNo")
      .lean();
    if (existing) {
      await cleanup(); // these fresh uploads won't be used
      return jsonError(
        `We already have your registration (${existing.registrationNo}). Our team will contact you soon.`,
        409,
      );
    }
    const [photo, front, back] = await Promise.all([
      verifyAsset(input.photo.publicId, "registration-photo"),
      verifyAsset(input.aadhaarFront.publicId, "aadhaar"),
      backId ? verifyAsset(backId, "aadhaar") : Promise.resolve(null),
    ]);
    if (!photo.ok) return jsonError(photo.error, 400, { fieldErrors: { photo: photo.error } });
    if (!front.ok) return jsonError(front.error, 400, { fieldErrors: { aadhaarFront: front.error } });
    if (back && !back.ok) return jsonError(back.error, 400, { fieldErrors: { aadhaarBack: back.error } });
    const privateFile = (a: typeof front.asset) => ({
      publicId: a.publicId,
      bytes: a.bytes,
      format: a.format,
      width: a.width,
      height: a.height,
    });

    const registrationNo = await nextRegistrationNo();
    await Registration.create({
      registrationNo,
      name: input.name,
      guardianName: input.guardianName,
      dob: new Date(`${input.dob}T00:00:00Z`),
      gender: input.gender,
      qualification: input.qualification,
      photo: photo.asset,
      mobile: input.mobile,
      alternateMobile: input.alternateMobile,
      email: input.email,
      address: input.address,
      city: input.city,
      state: input.state,
      pincode: input.pincode,
      courseSlug: course.slug,
      courseTitle: course.title,
      batchTime: input.batchTime,
      software: input.software,
      experience: input.experience,
      laptop: input.laptop,
      heardFrom: input.heardFrom,
      aadhaarLast4: aadhaarDigits(input.aadhaarNumber).slice(-4),
      aadhaarEnc: encryptAadhaar(aadhaarDigits(input.aadhaarNumber)),
      aadhaarFront: privateFile(front.asset),
      aadhaarBack: back ? privateFile(back.asset) : null,
      aadhaarSource: input.aadhaarSource,
      declarationAt: new Date(),
      ipHash: hashIp(ip),
    });

    return NextResponse.json({ ok: true, registrationNo });
  } catch (err) {
    console.error("[api/registrations]", err);
    // Never leave ID documents behind if the database write failed.
    await cleanup();
    return jsonError("We couldn't save your registration right now. Please try again shortly.", 503);
  }
}
