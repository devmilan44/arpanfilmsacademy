import { Schema, type InferSchemaType, type Model } from "mongoose";
import { defineModel } from "./defineModel";

const AdminSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 120 },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    passwordHash: { type: String, required: true, select: false },
    lastLoginAt: { type: Date },
  },
  { timestamps: true },
);

export type AdminDoc = InferSchemaType<typeof AdminSchema>;
export const Admin: Model<AdminDoc> = defineModel<AdminDoc>("Admin", AdminSchema);
