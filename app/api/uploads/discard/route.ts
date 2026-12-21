import { NextResponse, type NextRequest } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { discardFreshUpload } from "@/lib/cloudinary";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { isSameOrigin, jsonError, readJson } from "@/lib/http";
import type { UploadKind } from "@/lib/constants";
import { Registration } from "@/models/Registration";
import { Student } from "@/models/Student";

/** Upload kinds a visitor may discard: registration form files only. */
const DISCARDABLE: UploadKind[] = ["registration-photo", "aadhaar"];

/**
 * Deletes a registration-form upload the visitor replaced or removed before
 * submitting, so unused photos and Aadhaar copies don't stay in Cloudinary.
 * Refuses anything already saved on a registration or student, anything
 * outside the registration folders and anything older than a day.
 */
export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return jsonError("Forbidden", 403);

  const ip = await clientIp();
  if (!rateLimit(`discard:${ip}`, 30, 60 * 60_000).ok) return jsonError("Too many requests.", 429);

  const body = await readJson<{ publicId?: unknown; kind?: unknown }>(req, 2_000);
  const publicId = typeof body?.publicId === "string" ? body.publicId : "";
  const kind = body?.kind as UploadKind;
  if (!publicId || publicId.length > 200 || !DISCARDABLE.includes(kind)) return jsonError("Invalid request");

  await connectDB();
  const inUse =
    (await Registration.exists({
      $or: [{ "photo.publicId": publicId }, { "aadhaarFront.publicId": publicId }, { "aadhaarBack.publicId": publicId }],
    })) ||
    (await Student.exists({
      $or: [{ photoPublicId: publicId }, { "aadhaarFront.publicId": publicId }, { "aadhaarBack.publicId": publicId }],
    }));
  if (inUse) return jsonError("This file is in use.", 409);

  const ok = await discardFreshUpload(publicId, kind);
  return NextResponse.json({ ok }, { headers: { "Cache-Control": "no-store" } });
}
