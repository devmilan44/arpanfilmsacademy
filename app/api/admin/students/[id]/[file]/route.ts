import type { NextRequest } from "next/server";
import { Types } from "mongoose";
import { getCurrentAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { fetchPrivateImage } from "@/lib/cloudinary";
import { jsonError } from "@/lib/http";
import { Registration } from "@/models/Registration";
import { Student } from "@/models/Student";

const FILES = { "aadhaar-front": "aadhaarFront", "aadhaar-back": "aadhaarBack" } as const;

/**
 * Streams a student's Aadhaar image to a signed-in admin (the files are private
 * on Cloudinary). Students enrolled before they had their own copy fall back to
 * the registration they were enrolled from.
 */
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/admin/students/[id]/[file]">) {
  const { id, file } = await ctx.params;
  if (!(await getCurrentAdmin())) return jsonError("Unauthorized", 401);
  const field = FILES[file as keyof typeof FILES];
  if (!field || !Types.ObjectId.isValid(id)) return jsonError("Not found", 404);

  await connectDB();
  const student = await Student.findById(id).select("aadhaarFront aadhaarBack").lean();
  if (!student) return jsonError("Not found", 404);
  let publicId = student.aadhaarFront?.publicId ? student[field]?.publicId : undefined;
  if (!student.aadhaarFront?.publicId) {
    const reg = await Registration.findOne({ student: id }).sort({ createdAt: -1 }).select(field).lean();
    publicId = reg?.[field]?.publicId;
  }
  if (!publicId) return jsonError("Not found", 404);

  const img = await fetchPrivateImage(publicId);
  if (!img) return jsonError("Could not load the image. Please try again.", 502);

  return new Response(img.body, {
    headers: {
      "Content-Type": img.contentType,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": `inline; filename="${file}.jpg"`,
    },
  });
}
