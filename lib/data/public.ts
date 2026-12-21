import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { connectDB } from "@/lib/mongodb";
import { DEFAULT_COURSES } from "@/lib/constants";
import { WebsiteSettings } from "@/models/WebsiteSettings";
import { Course } from "@/models/Course";
import { InstagramReel } from "@/models/InstagramReel";
import { StudentReview } from "@/models/StudentReview";
import { toCourse, toPublicReview, toReel, toSettings } from "./mappers";
import type { CourseDTO, PublicReviewDTO, ReelDTO, SiteSettings } from "@/types";

/**
 * Cached public read models. Admin mutations call `updateTag(...)` with the
 * same tags so changes appear on the site immediately. If the database is
 * unreachable we serve safe defaults and retry after a minute.
 */
export const TAGS = {
  settings: "settings",
  courses: "courses",
  reels: "reels",
  reviews: "reviews",
} as const;

export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheTag(TAGS.settings);
  try {
    await connectDB();
    const doc = await WebsiteSettings.findOne({ key: "site" }).lean();
    cacheLife("content");
    return toSettings(doc);
  } catch (err) {
    console.error("[data] settings unavailable:", (err as Error).message);
    cacheLife("minutes");
    return toSettings(null);
  }
}

const fallbackCourses = (): CourseDTO[] =>
  DEFAULT_COURSES.map((c) => toCourse({ ...c, _id: c.slug, imageUrl: "", active: true }));

export async function getActiveCourses(): Promise<CourseDTO[]> {
  "use cache";
  cacheTag(TAGS.courses);
  try {
    await connectDB();
    const total = await Course.estimatedDocumentCount();
    cacheLife("content");
    if (total === 0) return fallbackCourses();
    const docs = await Course.find({ active: true }).sort({ order: 1, createdAt: 1 }).lean();
    return docs.map(toCourse);
  } catch (err) {
    console.error("[data] courses unavailable:", (err as Error).message);
    cacheLife("minutes");
    return fallbackCourses();
  }
}

export async function getActiveReels(): Promise<ReelDTO[]> {
  "use cache";
  cacheTag(TAGS.reels);
  try {
    await connectDB();
    const docs = await InstagramReel.find({ active: true }).sort({ order: 1, createdAt: -1 }).limit(30).lean();
    cacheLife("content");
    return docs.map(toReel);
  } catch (err) {
    console.error("[data] reels unavailable:", (err as Error).message);
    cacheLife("minutes");
    return [];
  }
}

/** Only approved reviews whose author consented to publication. */
export async function getPublishedReviews(): Promise<PublicReviewDTO[]> {
  "use cache";
  cacheTag(TAGS.reviews);
  try {
    await connectDB();
    const docs = await StudentReview.find({ status: "approved", consentToPublish: true })
      .sort({ order: 1, createdAt: -1 }) // the admin's drag order; "featured" only adds a star
      .limit(24)
      .select("-ipHash") // mobile is only passed on (publicMobile) when the student agreed
      .lean();
    cacheLife("content");
    return docs.map(toPublicReview);
  } catch (err) {
    console.error("[data] reviews unavailable:", (err as Error).message);
    cacheLife("minutes");
    return [];
  }
}
