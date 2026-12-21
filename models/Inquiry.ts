import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { INQUIRY_STATUSES } from "../lib/constants";

const InquirySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    mobile: { type: String, required: true, trim: true, maxlength: 20 },
    courseSlug: { type: String, required: true, maxlength: 80 },
    courseTitle: { type: String, required: true, maxlength: 100 },
    preferredTime: { type: String, default: "", maxlength: 80 },
    demoSlot: { type: String, default: "", maxlength: 80 },
    software: { type: String, default: "", maxlength: 60 },
    message: { type: String, default: "", maxlength: 1000 },
    status: { type: String, enum: INQUIRY_STATUSES, default: "new" },
    notes: { type: String, default: "", maxlength: 2000 },
    source: { type: String, default: "website", maxlength: 40 },
    consentAt: { type: Date, required: true },
    whatsappNotified: { type: Boolean, default: false },
    whatsappError: { type: String, default: "" },
    ipHash: { type: String, default: "" },
  },
  { timestamps: true },
);
InquirySchema.index({ createdAt: -1 });
InquirySchema.index({ status: 1, createdAt: -1 });
InquirySchema.index({ courseSlug: 1, createdAt: -1 });
InquirySchema.index({ mobile: 1, createdAt: -1 });

export type InquiryDoc = InferSchemaType<typeof InquirySchema>;
export const Inquiry: Model<InquiryDoc> = (models.Inquiry as Model<InquiryDoc>) || model<InquiryDoc>("Inquiry", InquirySchema);
