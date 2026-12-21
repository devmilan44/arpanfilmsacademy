import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const CourseSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 80, match: /^[a-z0-9-]+$/ },
    tagline: { type: String, default: "", maxlength: 140 },
    description: { type: String, default: "", maxlength: 1200 },
    highlights: { type: [String], default: [] },
    duration: { type: String, default: "", maxlength: 60 },
    imageUrl: { type: String, default: "" },
    imagePublicId: { type: String, default: "" },
    active: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);
CourseSchema.index({ active: 1, order: 1 });

export type CourseDoc = InferSchemaType<typeof CourseSchema>;
export const Course: Model<CourseDoc> = (models.Course as Model<CourseDoc>) || model<CourseDoc>("Course", CourseSchema);
