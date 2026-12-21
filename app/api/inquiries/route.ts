import { NextResponse, type NextRequest } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { inquirySchema, fieldErrors } from "@/lib/validation";
import { clientIp, hashIp, rateLimit } from "@/lib/rate-limit";
import { looksLikeBot, verifyCaptcha } from "@/lib/captcha";
import { isSameOrigin, jsonError, readJson } from "@/lib/http";
import { inquiryClickToChat, notifyAcademyOfInquiry } from "@/lib/whatsapp";
import { getActiveCourses, getSiteSettings } from "@/lib/data/public";
import { Inquiry } from "@/models/Inquiry";

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return jsonError("Forbidden", 403);

  const ip = await clientIp();
  const limit = rateLimit(`inquiry:${ip}`, 5, 10 * 60_000);
  if (!limit.ok) {
    return jsonError("Too many requests. Please try again in a few minutes.", 429, { retryAfter: limit.retryAfter });
  }

  const body = await readJson(req);
  if (!body) return jsonError("Invalid request");

  const parsed = inquirySchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Please check the highlighted fields.", 400, { fieldErrors: fieldErrors(parsed.error) });
  }
  const input = parsed.data;

  // Bots get a quiet "success" so they don't learn what tripped them.
  if (looksLikeBot(input)) return NextResponse.json({ ok: true, whatsappSent: false, whatsappLink: "" });
  if (!(await verifyCaptcha(input.turnstileToken, ip))) {
    return jsonError("Verification failed. Please complete the check and try again.");
  }

  const [courses, settings] = await Promise.all([getActiveCourses(), getSiteSettings()]);
  const course = courses.find((c) => c.slug === input.courseSlug);
  if (!course) return jsonError("Please choose a course.", 400, { fieldErrors: { courseSlug: "Select a course" } });

  const message = {
    name: input.name,
    mobile: input.mobile,
    courseTitle: course.title,
    preferredTime: input.preferredTime,
    demoSlot: input.demoSlot,
    software: input.software,
    message: input.message,
  };
  const whatsappLink = inquiryClickToChat(settings.whatsapp || settings.phone, message, settings.academyName);

  try {
    await connectDB();
    const recent = await Inquiry.findOne({
      mobile: input.mobile,
      courseSlug: course.slug,
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60_000) },
    })
      .select("_id")
      .lean();
    if (recent) {
      return NextResponse.json({ ok: true, duplicate: true, whatsappSent: false, whatsappLink });
    }

    const doc = await Inquiry.create({
      ...message,
      courseSlug: course.slug,
      source: input.source || "website",
      consentAt: new Date(),
      ipHash: hashIp(ip),
    });

    const wa = await notifyAcademyOfInquiry(message);
    await Inquiry.updateOne(
      { _id: doc._id },
      { $set: { whatsappNotified: wa.sent, whatsappError: wa.sent ? "" : (wa.error ?? "") } },
    );

    return NextResponse.json({ ok: true, whatsappSent: wa.sent, whatsappLink });
  } catch (err) {
    console.error("[api/inquiries]", err);
    return jsonError(
      "We couldn't save your inquiry right now. Please message us on WhatsApp instead.",
      503,
      { whatsappLink },
    );
  }
}
