import type { NextRequest } from "next/server";
import { Types } from "mongoose";
import { getCurrentAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { fetchPrivateImage } from "@/lib/cloudinary";
import { jsonError } from "@/lib/http";
import { Registration } from "@/models/Registration";

const FILES = { "aadhaar-front": "aadhaarFront", "aadhaar-back": "aadhaarBack" } as const;

/**
 * Streams a registration's Aadhaar card image to a signed-in admin.
 * The files are private on Cloudinary, so this is the only way to view them.
 */
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/admin/registrations/[id]/[file]">) {
  const { id, file } = await ctx.params;
  if (!(await getCurrentAdmin())) return jsonError("Unauthorized", 401);
  const field = FILES[file as keyof typeof FILES];
  if (!field || !Types.ObjectId.isValid(id)) return jsonError("Not found", 404);

  await connectDB();
  const doc = await Registration.findById(id).select(field).lean();
  const publicId = doc?.[field]?.publicId;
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
