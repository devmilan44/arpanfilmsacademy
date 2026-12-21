import "server-only";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { cloudinaryEnabled, destroyAsset, listSiteAssets } from "@/lib/cloudinary";

/**
 * Removes Cloudinary files that nothing on the site uses any more — uploads that
 * were replaced, removed or abandoned in a form before saving.
 *
 * Safety:
 * - Only files in the site's own `arpan-film-academy/` folders are considered.
 * - A file counts as "in use" if its public ID appears ANYWHERE in the database
 *   (in a publicId field or inside a URL), across every collection.
 * - Files younger than `minAgeMs` are kept, so a form that is still being filled
 *   in (e.g. a student recording a review) never loses its upload.
 */
const DEFAULT_MIN_AGE_MS = 6 * 60 * 60 * 1000; // 6 hours
const THROTTLE_MS = 10 * 60 * 1000;
let lastRun = 0;

async function referencedStrings(): Promise<string[]> {
  await connectDB();
  const db = mongoose.connection.db!;
  const out: string[] = [];
  const walk = (v: unknown) => {
    if (typeof v === "string") out.push(v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object" && !(v instanceof Date) && !(v instanceof mongoose.Types.ObjectId)) {
      Object.values(v).forEach(walk);
    }
  };
  for (const { name } of await db.listCollections().toArray()) {
    if (name.startsWith("system.")) continue;
    for await (const doc of db.collection(name).find({})) walk(doc);
  }
  return out;
}

export async function sweepUnusedMedia({
  minAgeMs = DEFAULT_MIN_AGE_MS,
  dryRun = false,
}: { minAgeMs?: number; dryRun?: boolean } = {}) {
  if (!cloudinaryEnabled()) return { checked: 0, removed: [] as string[] };
  const [assets, strings] = await Promise.all([listSiteAssets(), referencedStrings()]);
  const haystack = strings.join("\n");
  const cutoff = Date.now() - minAgeMs;

  const unused = assets.filter((a) => new Date(a.createdAt).getTime() < cutoff && !haystack.includes(a.publicId));
  if (!dryRun) {
    for (const a of unused) await destroyAsset(a.publicId, a.resourceType);
  }
  return { checked: assets.length, removed: unused.map((a) => `${a.resourceType}:${a.publicId}`) };
}

/** Fire-and-forget variant for after admin saves/deletes; runs at most every 10 minutes. */
export async function sweepUnusedMediaThrottled() {
  if (Date.now() - lastRun < THROTTLE_MS) return;
  lastRun = Date.now();
  try {
    const { removed } = await sweepUnusedMedia();
    if (removed.length) console.info(`[media-cleanup] removed ${removed.length} unused file(s)`);
  } catch (err) {
    console.error("[media-cleanup] sweep failed", (err as Error).message);
  }
}
