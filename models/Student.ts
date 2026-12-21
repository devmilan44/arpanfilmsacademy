import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { STUDENT_STATUSES } from "../lib/constants";
import { PrivateFileSchema } from "./MediaSchema";

const StudentSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    mobile: { type: String, required: true, unique: true, trim: true, maxlength: 20 },
    email: { type: String, default: "", lowercase: true, trim: true, maxlength: 120 },
    photoUrl: { type: String, default: "" },
    photoPublicId: { type: String, default: "" },
    courseSlug: { type: String, default: "", maxlength: 80 },
    joiningDate: { type: Date },

    // Admission details (same as the website registration form; copied from it on enrolment).
    guardianName: { type: String, default: "", trim: true, maxlength: 80 },
    dob: { type: Date, default: null },
    gender: { type: String, default: "", maxlength: 20 },
    qualification: { type: String, default: "", maxlength: 40 },
    alternateMobile: { type: String, default: "", maxlength: 20 },
    address: { type: String, default: "", maxlength: 400 },
    city: { type: String, default: "", maxlength: 60 },
    state: { type: String, default: "", maxlength: 60 },
    pincode: { type: String, default: "", maxlength: 6 },
    batchTime: { type: String, default: "", maxlength: 80 },
    software: { type: String, default: "", maxlength: 60 },
    experience: { type: String, default: "", maxlength: 40 },
    laptop: { type: String, default: "", maxlength: 40 },
    heardFrom: { type: String, default: "", maxlength: 40 },
    /** Only the last 4 digits of the Aadhaar number are stored. */
    aadhaarLast4: { type: String, default: "", maxlength: 4 },
    /** Full number, AES-256-GCM encrypted (see lib/aadhaar-crypto). Never selected for lists. */
    aadhaarEnc: { type: String, default: "", select: false },
    aadhaarFront: { type: PrivateFileSchema, default: null },
    aadhaarBack: { type: PrivateFileSchema, default: null },
    aadhaarSource: { type: String, enum: ["photos", "e-aadhaar"], default: "photos" },

    status: { type: String, enum: STUDENT_STATUSES, default: "active" },
    notes: { type: String, default: "", maxlength: 2000 },
  },
  { timestamps: true },
);
StudentSchema.index({ createdAt: -1 });
StudentSchema.index({ courseSlug: 1, status: 1 });

export type StudentDoc = InferSchemaType<typeof StudentSchema>;
export const Student: Model<StudentDoc> = (models.Student as Model<StudentDoc>) || model<StudentDoc>("Student", StudentSchema);
