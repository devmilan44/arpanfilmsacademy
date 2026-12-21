import { Schema, type InferSchemaType, type Model } from "mongoose";
import { defineModel } from "./defineModel";
import { REVIEW_STATUSES, SKILL_LEVELS } from "../lib/constants";
import { MediaSchema } from "./MediaSchema";


/**
 * Reviews are submitted through ONE public link and are independent of the
 * Student collection. `student` is filled only when the mobile number happens
 * to match an existing student record.
 */
const StudentReviewSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    mobile: { type: String, required: true, trim: true, maxlength: 20 },
    courseSlug: { type: String, required: true, maxlength: 80 },
    courseTitle: { type: String, required: true, maxlength: 100 },
    previousSkillLevel: { type: String, enum: SKILL_LEVELS, required: true },
    currentSkillLevel: { type: String, enum: SKILL_LEVELS, required: true },
    feedback: { type: String, default: "", maxlength: 2000 },
    video: { type: MediaSchema, default: null },
    photo: { type: MediaSchema, default: null },
    status: { type: String, enum: REVIEW_STATUSES, default: "pending" },
    featured: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    consentToPublish: { type: Boolean, default: false },
    consentAt: { type: Date },
    /** The student agreed to show their mobile number publicly with the review. */
    showMobile: { type: Boolean, default: false },
    reviewedAt: { type: Date },
    student: { type: Schema.Types.ObjectId, ref: "Student", default: null },
    source: { type: String, enum: ["public-form", "admin"], default: "public-form" },
    ipHash: { type: String, default: "" },
  },
  { timestamps: true },
);
StudentReviewSchema.index({ status: 1, featured: -1, order: 1 });
StudentReviewSchema.index({ mobile: 1, createdAt: -1 });
StudentReviewSchema.index({ createdAt: -1 });

export type StudentReviewDoc = InferSchemaType<typeof StudentReviewSchema>;
export const StudentReview: Model<StudentReviewDoc> =
  defineModel<StudentReviewDoc>("StudentReview", StudentReviewSchema);
