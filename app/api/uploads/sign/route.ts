import { NextResponse, type NextRequest } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { cloudinaryEnabled, signUpload } from "@/lib/cloudinary";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { isSameOrigin, jsonError, readJson } from "@/lib/http";
import type { UploadKind } from "@/lib/constants";

const PUBLIC_KINDS: UploadKind[] = ["review-video", "review-photo", "registration-photo", "aadhaar"];
const ADMIN_KINDS: UploadKind[] = ["admin-image", "admin-video", "reel-video"];

/** Issues a short-lived Cloudinary upload signature. The API secret never leaves the server. */
export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return jsonError("Forbidden", 403);
  if (!cloudinaryEnabled()) return jsonError("Uploads are not configured yet.", 503);

  const body = await readJson<{ kind?: string }>(req, 2_000);
  const kind = body?.kind as UploadKind | undefined;

  if (kind && ADMIN_KINDS.includes(kind)) {
    if (!(await getCurrentAdmin())) return jsonError("Unauthorized", 401);
  } else if (kind && PUBLIC_KINDS.includes(kind)) {
    const ip = await clientIp();
    const limit = rateLimit(`sign:${ip}`, 12, 60 * 60_000);
    if (!limit.ok) return jsonError("Too many uploads. Please try again later.", 429);
  } else {
    return jsonError("Invalid upload type");
  }

  return NextResponse.json({ ok: true, ...signUpload(kind) }, { headers: { "Cache-Control": "no-store" } });
}
