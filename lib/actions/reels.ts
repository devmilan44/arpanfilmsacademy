"use server";
import type { ActionResult } from "@/types";
import { updateTag } from "next/cache";
import { reelSchema } from "@/lib/validation";
import { parseInstagramUrl } from "@/lib/instagram";
import { destroyAsset, isOwnCloudinaryUrl, verifyAsset, type VerifiedAsset } from "@/lib/cloudinary";
import { TAGS } from "@/lib/data/public";
import { InstagramReel } from "@/models/InstagramReel";
import { adminAction, assertId, assertIds, parse } from "./_helpers";

export async function saveReel(id: string | null, input: unknown) {
  return adminAction(async (): Promise<ActionResult> => {
    const data = parse(reelSchema, input);
    const ig = data.url ? parseInstagramUrl(data.url) : null;
    if (!isOwnCloudinaryUrl(data.thumbnailUrl)) {
      return { ok: false, error: "Please upload the cover image using the uploader." };
    }
    const { videoPublicId, removeVideo, ...rest } = data;
    const payload = { ...rest, url: ig?.canonical ?? "", shortcode: ig?.shortcode ?? "" };

    if (ig) {
      const dup = await InstagramReel.findOne({ url: ig.canonical }).select("_id").lean();
      if (dup && String(dup._id) !== id) {
        return { ok: false, error: "This reel is already added.", fieldErrors: { url: "Already added" } };
      }
    }

    const existing = id ? await InstagramReel.findById(assertId(id)) : null;
    if (id && !existing) return { ok: false, error: "Reel not found." };

    // The reel video is required — it is what plays on the site (the link only powers "View").
    const currentVideoId: string = existing?.video?.publicId ?? "";
    if (!videoPublicId && (removeVideo || !currentVideoId)) {
      const error = "Please upload the reel video.";
      return { ok: false, error, fieldErrors: { video: error } };
    }
    let video: VerifiedAsset | undefined; // undefined = unchanged
    if (videoPublicId && videoPublicId !== currentVideoId) {
      const v = await verifyAsset(videoPublicId, "reel-video");
      if (!v.ok) return { ok: false, error: v.error, fieldErrors: { video: v.error } };
      video = v.asset;
    }
    if (video !== undefined && currentVideoId) await destroyAsset(currentVideoId, "video");

    if (existing) {
      if (existing.thumbnailPublicId && existing.thumbnailPublicId !== payload.thumbnailPublicId) {
        await destroyAsset(existing.thumbnailPublicId, "image");
      }
      existing.set(payload);
      if (video !== undefined) existing.set("video", video);
      await existing.save();
    } else {
      // New reels appear first.
      await InstagramReel.updateMany({}, { $inc: { order: 1 } });
      await InstagramReel.create({ ...payload, video: video ?? null, order: 0 });
    }
    updateTag(TAGS.reels);
    return { ok: true, message: id ? "Reel updated" : "Reel added" };
  });
}

export async function toggleReel(id: string, active: boolean) {
  return adminAction(async (): Promise<ActionResult> => {
    await InstagramReel.updateOne({ _id: assertId(id) }, { $set: { active: Boolean(active) } });
    updateTag(TAGS.reels);
    return { ok: true, message: active ? "Reel enabled" : "Reel disabled" };
  });
}

export async function deleteReel(id: string) {
  return adminAction(async (): Promise<ActionResult> => {
    const doc = await InstagramReel.findByIdAndDelete(assertId(id)).lean();
    if (doc?.thumbnailPublicId) await destroyAsset(doc.thumbnailPublicId, "image");
    if (doc?.video?.publicId) await destroyAsset(doc.video.publicId, "video");
    updateTag(TAGS.reels);
    return { ok: true, message: "Reel deleted" };
  });
}

export async function reorderReels(ids: string[]) {
  return adminAction(async (): Promise<ActionResult> => {
    const oids = assertIds(ids);
    await InstagramReel.bulkWrite(
      oids.map((_id, order) => ({ updateOne: { filter: { _id }, update: { $set: { order } } } })),
    );
    updateTag(TAGS.reels);
    return { ok: true, message: "Order saved" };
  });
}
