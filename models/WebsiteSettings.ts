import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** Singleton document (key = "site") holding all editable site content. */
const WebsiteSettingsSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: "site" },
    academyName: { type: String, default: "ARPAN FILMS ACADEMY", maxlength: 80 },
    tagline: { type: String, default: "", maxlength: 120 },
    logoUrl: { type: String, default: "" },
    logoPublicId: { type: String, default: "" },
    heroEyebrow: { type: String, default: "", maxlength: 80 },
    heroHeading: { type: String, default: "", maxlength: 140 },
    heroDescription: { type: String, default: "", maxlength: 400 },
    heroMediaUrl: { type: String, default: "" },
    phone: { type: String, default: "" },
    email: { type: String, default: "" },
    whatsapp: { type: String, default: "" },
    address: { type: String, default: "", maxlength: 400 },
    mapUrl: { type: String, default: "" },
    instagram: { type: String, default: "" },
    youtube: { type: String, default: "" },
    facebook: { type: String, default: "" },
    otherLinks: {
      type: [new Schema({ label: String, url: String }, { _id: false })],
      default: [],
    },
    footerDescription: { type: String, default: "", maxlength: 400 },
    /** Search engines (SEO). Empty = sensible defaults built from the fields above. */
    seoTitle: { type: String, default: "", maxlength: 70 },
    seoDescription: { type: String, default: "", maxlength: 170 },
    city: { type: String, default: "", maxlength: 60 },
    googleVerification: { type: String, default: "", maxlength: 120 },
    popupEnabled: { type: Boolean, default: true },
    popupDelaySeconds: { type: Number, default: 8, min: 0, max: 120 },
  },
  { timestamps: true },
);

export type WebsiteSettingsDoc = InferSchemaType<typeof WebsiteSettingsSchema>;
export const WebsiteSettings: Model<WebsiteSettingsDoc> =
  (models.WebsiteSettings as Model<WebsiteSettingsDoc>) ||
  model<WebsiteSettingsDoc>("WebsiteSettings", WebsiteSettingsSchema);
