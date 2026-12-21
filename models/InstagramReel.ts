import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { MediaSchema } from "./MediaSchema";

const InstagramReelSchema = new Schema(
  {
    /** Instagram link — optional for now (reels are uploaded videos; "View on Instagram" is paused). */
    url: { type: String, default: "", trim: true, maxlength: 300 },
    shortcode: { type: String, default: "", maxlength: 60 },
    title: { type: String, default: "", maxlength: 100 },
    description: { type: String, default: "", maxlength: 300 },
    thumbnailUrl: { type: String, default: "" },
    thumbnailPublicId: { type: String, default: "" },
    /** Optional self-hosted copy of the reel, played directly on the website. */
    video: { type: MediaSchema, default: null },
    active: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);
InstagramReelSchema.index({ active: 1, order: 1 });
// A link may only be used once, but any number of reels can have no link.
InstagramReelSchema.index({ url: 1 }, { unique: true, partialFilterExpression: { url: { $gt: "" } } });

export type InstagramReelDoc = InferSchemaType<typeof InstagramReelSchema>;
export const InstagramReel: Model<InstagramReelDoc> =
  (models.InstagramReel as Model<InstagramReelDoc>) || model<InstagramReelDoc>("InstagramReel", InstagramReelSchema);
