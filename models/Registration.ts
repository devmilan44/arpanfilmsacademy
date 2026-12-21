import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { REGISTRATION_STATUSES } from "../lib/constants";
import { MediaSchema, PrivateFileSchema } from "./MediaSchema";

const RegistrationSchema = new Schema(
  {
    registrationNo: { type: String, required: true, unique: true, maxlength: 30 },
    status: { type: String, enum: REGISTRATION_STATUSES, default: "new" },

    // Personal
    name: { type: String, required: true, trim: true, maxlength: 80 },
    guardianName: { type: String, required: true, trim: true, maxlength: 80 },
    dob: { type: Date, required: true },
    gender: { type: String, default: "", maxlength: 20 },
    qualification: { type: String, default: "", maxlength: 40 },
    photo: { type: MediaSchema, required: true },

    // Contact
    mobile: { type: String, required: true, trim: true, maxlength: 20 },
    alternateMobile: { type: String, default: "", maxlength: 20 },
    email: { type: String, default: "", lowercase: true, trim: true, maxlength: 120 },
    address: { type: String, required: true, maxlength: 400 },
    city: { type: String, required: true, maxlength: 60 },
    state: { type: String, required: true, maxlength: 60 },
    pincode: { type: String, required: true, maxlength: 6 },

    // Course
    courseSlug: { type: String, required: true, maxlength: 80 },
    courseTitle: { type: String, required: true, maxlength: 100 },
    batchTime: { type: String, default: "", maxlength: 80 },
    software: { type: String, default: "", maxlength: 60 },
    experience: { type: String, default: "", maxlength: 40 },
    laptop: { type: String, default: "", maxlength: 40 },
    heardFrom: { type: String, default: "", maxlength: 40 },

    // Identity: only the last 4 digits of the Aadhaar number are stored.
    aadhaarLast4: { type: String, required: true, maxlength: 4 },
    /** Full number, AES-256-GCM encrypted (see lib/aadhaar-crypto). Never selected for lists. */
    aadhaarEnc: { type: String, default: "", select: false },
    aadhaarFront: { type: PrivateFileSchema, required: true },
    aadhaarBack: { type: PrivateFileSchema, default: null },
    /** "photos" (front + back) or "e-aadhaar" (one image converted from the PDF). */
    aadhaarSource: { type: String, enum: ["photos", "e-aadhaar"], default: "photos" },

    declarationAt: { type: Date, required: true },
    notes: { type: String, default: "", maxlength: 2000 },
    student: { type: Schema.Types.ObjectId, ref: "Student", default: null },
    enrolledAt: { type: Date, default: null },
    ipHash: { type: String, default: "" },
  },
  { timestamps: true },
);
RegistrationSchema.index({ createdAt: -1 });
RegistrationSchema.index({ status: 1, createdAt: -1 });
RegistrationSchema.index({ mobile: 1, createdAt: -1 });

export type RegistrationDoc = InferSchemaType<typeof RegistrationSchema>;
export const Registration: Model<RegistrationDoc> =
  (models.Registration as Model<RegistrationDoc>) || model<RegistrationDoc>("Registration", RegistrationSchema);

/** Sequence numbers (e.g. registration numbers). */
const CounterSchema = new Schema({ _id: { type: String, required: true }, seq: { type: Number, default: 0 } });
export const Counter: Model<{ _id: string; seq: number }> =
  (models.Counter as Model<{ _id: string; seq: number }>) || model<{ _id: string; seq: number }>("Counter", CounterSchema);

/** "AFA-2026-0001": year-based, increasing, never reused. */
export async function nextRegistrationNo() {
  const year = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 4);
  const c = await Counter.findOneAndUpdate(
    { _id: `registration-${year}` },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after" },
  ).lean();
  return `AFA-${year}-${String(c!.seq).padStart(4, "0")}`;
}
