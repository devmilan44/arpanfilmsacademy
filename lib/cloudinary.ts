import "server-only";
import { v2 as cloudinary } from "cloudinary";
import { UPLOAD_LIMITS, videoMaxSecondsFor, type UploadKind } from "./constants";

/**
 * Cloudinary integration.
 * Browsers upload DIRECTLY to Cloudinary using a short-lived signature issued
 * by our server, so the API secret never leaves the server and large videos
 * never pass through our own API. After upload we re-check the asset through
 * the Admin API (type, size, duration, folder) before saving anything.
 */
let configured = false;
export function cloudinaryEnabled() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET,
  );
}

function client() {
  if (!cloudinaryEnabled()) throw new Error("Cloudinary is not configured");
  if (!configured) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    configured = true;
  }
  return cloudinary;
}

const KIND_CONFIG: Record<
  UploadKind,
  {
    folder: string;
    resourceType: "image" | "video";
    formats: readonly string[];
    maxBytes: number;
    /** "private": the original can't be opened from any public URL (used for ID documents). */
    deliveryType?: "upload" | "private";
  }
> = {
  "review-video": {
    folder: "arpan-film-academy/reviews/videos",
    resourceType: "video",
    formats: UPLOAD_LIMITS.videoFormats,
    maxBytes: UPLOAD_LIMITS.videoMaxBytes,
  },
  "review-photo": {
    folder: "arpan-film-academy/reviews/photos",
    resourceType: "image",
    formats: UPLOAD_LIMITS.imageFormats,
    maxBytes: UPLOAD_LIMITS.imageMaxBytes,
  },
  "admin-image": {
    folder: "arpan-film-academy/site",
    resourceType: "image",
    formats: UPLOAD_LIMITS.imageFormats,
    maxBytes: UPLOAD_LIMITS.imageMaxBytes,
  },
  "reel-video": {
    folder: "arpan-film-academy/reels",
    resourceType: "video",
    formats: UPLOAD_LIMITS.videoFormats,
    maxBytes: UPLOAD_LIMITS.videoMaxBytes,
  },
  "registration-photo": {
    folder: "arpan-film-academy/registrations/photos",
    resourceType: "image",
    formats: UPLOAD_LIMITS.imageFormats,
    maxBytes: UPLOAD_LIMITS.imageMaxBytes,
  },
  aadhaar: {
    folder: "arpan-film-academy/registrations/aadhaar",
    resourceType: "image",
    formats: UPLOAD_LIMITS.imageFormats,
    maxBytes: UPLOAD_LIMITS.imageMaxBytes,
    deliveryType: "private",
  },
  "admin-video": {
    folder: "arpan-film-academy/reviews/videos",
    resourceType: "video",
    formats: UPLOAD_LIMITS.videoFormats,
    maxBytes: UPLOAD_LIMITS.videoMaxBytes,
  },
};

export function kindConfig(kind: UploadKind) {
  return KIND_CONFIG[kind];
}

export function signUpload(kind: UploadKind) {
  const c = client();
  const cfg = KIND_CONFIG[kind];
  const timestamp = Math.round(Date.now() / 1000);
  const params: Record<string, string | number> = {
    timestamp,
    folder: cfg.folder,
    allowed_formats: cfg.formats.join(","),
  };
  if (cfg.deliveryType === "private") params.type = "private";
  const signature = c.utils.api_sign_request(params, process.env.CLOUDINARY_API_SECRET!);
  return {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME!,
    apiKey: process.env.CLOUDINARY_API_KEY!,
    resourceType: cfg.resourceType,
    timestamp,
    signature,
    folder: cfg.folder,
    allowedFormats: String(params.allowed_formats),
    maxBytes: cfg.maxBytes,
    ...(params.type ? { type: String(params.type) } : {}),
  };
}

export type VerifiedAsset = {
  publicId: string;
  url: string;
  posterUrl: string;
  duration: number;
  bytes: number;
  format: string;
  width: number;
  height: number;
};

/** Confirms an uploaded asset exists, sits in the expected folder and respects limits. */
export async function verifyAsset(
  publicId: string,
  kind: UploadKind,
): Promise<{ ok: true; asset: VerifiedAsset } | { ok: false; error: string }> {
  const c = client();
  const cfg = KIND_CONFIG[kind];
  let res: Record<string, unknown>;
  try {
    res = await c.api.resource(publicId, { resource_type: cfg.resourceType, type: cfg.deliveryType ?? "upload" });
  } catch {
    return { ok: false, error: "Uploaded file could not be found. Please upload it again." };
  }
  const folder = String(res.asset_folder ?? res.folder ?? "");
  const inFolder = publicId.startsWith(`${cfg.folder}/`) || folder === cfg.folder;
  if (!inFolder) return { ok: false, error: "Invalid upload reference." };

  const format = String(res.format ?? "").toLowerCase();
  const bytes = Number(res.bytes ?? 0);
  const duration = Number(res.duration ?? 0);

  const drop = () => destroyAsset(publicId, cfg.resourceType, cfg.deliveryType);
  if (!cfg.formats.includes(format)) {
    await drop();
    return { ok: false, error: "This file type is not allowed." };
  }
  if (bytes > cfg.maxBytes) {
    await drop();
    return { ok: false, error: "File is too large." };
  }
  const maxSeconds = videoMaxSecondsFor(kind);
  if (cfg.resourceType === "video" && duration > maxSeconds + 1) {
    await drop();
    return { ok: false, error: `Video must be ${maxSeconds / 60} minutes or shorter.` };
  }

  return {
    ok: true,
    asset: {
      publicId,
      // Private files have no public URL; admins view them through /api/admin/registrations.
      url: cfg.deliveryType === "private" ? "" : cfg.resourceType === "video" ? videoUrl(publicId) : imageUrl(publicId),
      posterUrl: cfg.resourceType === "video" ? videoPosterUrl(publicId) : "",
      duration,
      bytes,
      format,
      width: Number(res.width ?? 0),
      height: Number(res.height ?? 0),
    },
  };
}

/**
 * Deletes a file a visitor uploaded but then replaced or removed before
 * submitting a form. Only files of this kind's folder, uploaded within
 * `maxAgeMs`, are touched; callers must also check that nothing saved uses it.
 */
export async function discardFreshUpload(publicId: string, kind: UploadKind, maxAgeMs = 24 * 60 * 60_000) {
  const cfg = KIND_CONFIG[kind];
  if (!cloudinaryEnabled() || !publicId.startsWith(`${cfg.folder}/`) || !/^[\w\-/]+$/.test(publicId)) return false;
  let res: Record<string, unknown>;
  try {
    res = await client().api.resource(publicId, { resource_type: cfg.resourceType, type: cfg.deliveryType ?? "upload" });
  } catch {
    return true; // already gone
  }
  const created = Date.parse(String(res.created_at ?? ""));
  if (!Number.isFinite(created) || Date.now() - created > maxAgeMs) return false;
  return destroyAsset(publicId, cfg.resourceType, cfg.deliveryType);
}

/**
 * Permanently deletes a file from Cloudinary (and purges it from the CDN).
 * Retries once; never throws, so a Cloudinary hiccup can't block an admin delete.
 * Returns true when the file is gone ("ok" or already "not found").
 */
export async function destroyAsset(
  publicId: string | undefined | null,
  resourceType: "image" | "video",
  type: "upload" | "private" = "upload",
) {
  if (!publicId || !cloudinaryEnabled()) return true;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = (await client().uploader.destroy(publicId, { resource_type: resourceType, type, invalidate: true })) as {
        result?: string;
      };
      if (res?.result === "ok" || res?.result === "not found") return true;
      console.error("[cloudinary] destroy returned", res?.result, publicId);
    } catch (err) {
      console.error("[cloudinary] destroy failed", publicId, (err as Error).message);
    }
  }
  return false;
}

export const SITE_ROOT_FOLDER = "arpan-film-academy";

/** Every file the site has uploaded (everything under the site's root folder). */
export async function listSiteAssets() {
  const c = client();
  const out: { publicId: string; resourceType: "image" | "video"; createdAt: string }[] = [];
  let cursor: string | undefined;
  do {
    let q = c.search.expression(`folder:${SITE_ROOT_FOLDER}/*`).max_results(500);
    if (cursor) q = q.next_cursor(cursor);
    const res = (await q.execute()) as {
      resources: { public_id: string; resource_type: string; created_at: string }[];
      next_cursor?: string;
    };
    for (const r of res.resources) {
      if (r.resource_type === "image" || r.resource_type === "video") {
        out.push({ publicId: r.public_id, resourceType: r.resource_type, createdAt: r.created_at });
      }
    }
    cursor = res.next_cursor;
  } while (cursor);
  return out;
}

/** Optimised, mobile-friendly MP4 delivery (720p max, automatic quality). */
export function videoUrl(publicId: string) {
  return client().url(publicId, {
    resource_type: "video",
    secure: true,
    format: "mp4",
    transformation: [{ width: 720, height: 1280, crop: "limit", quality: "auto", video_codec: "auto" }],
  });
}

export function videoPosterUrl(publicId: string) {
  return client().url(publicId, {
    resource_type: "video",
    secure: true,
    format: "jpg",
    transformation: [{ start_offset: "1", width: 720, height: 1280, crop: "limit", quality: "auto" }],
  });
}

export function imageUrl(publicId: string) {
  return client().url(publicId, {
    secure: true,
    format: "jpg",
    transformation: [{ width: 1600, crop: "limit", quality: "auto" }],
  });
}

/** Admin-supplied URLs must point at our own Cloudinary account. */
export function isOwnCloudinaryUrl(url: string) {
  if (!url) return true;
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  return Boolean(cloud) && url.startsWith(`https://res.cloudinary.com/${cloud}/`);
}

/**
 * Fetches a private image (e.g. an Aadhaar card) on the server, resized to a
 * viewable JPG. The signed URL never leaves the server: admins get the bytes
 * through an authenticated route, so the file has no shareable public link.
 */
export async function fetchPrivateImage(publicId: string): Promise<{ body: ArrayBuffer; contentType: string } | null> {
  const c = client();
  const tries = [
    c.url(publicId, {
      type: "private",
      sign_url: true,
      secure: true,
      format: "jpg",
      transformation: [{ width: 2000, crop: "limit", quality: "auto:good" }],
    }),
    c.utils.private_download_url(publicId, "jpg", {
      resource_type: "image",
      type: "private",
      expires_at: Math.round(Date.now() / 1000) + 300,
    }),
  ];
  for (const url of tries) {
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (res.ok) return { body: await res.arrayBuffer(), contentType: res.headers.get("content-type") || "image/jpeg" };
      console.error("[cloudinary] private image fetch", res.status, publicId);
    } catch (err) {
      console.error("[cloudinary] private image fetch failed", publicId, (err as Error).message);
    }
  }
  return null;
}
