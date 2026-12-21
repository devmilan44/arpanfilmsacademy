import { Schema } from "mongoose";

/** An uploaded Cloudinary asset with the metadata we verified on the server. */
export const MediaSchema = new Schema(
  {
    publicId: { type: String, required: true },
    url: { type: String, required: true },
    posterUrl: { type: String, default: "" },
    duration: { type: Number, default: 0 },
    bytes: { type: Number, default: 0 },
    format: { type: String, default: "" },
    width: { type: Number, default: 0 },
    height: { type: Number, default: 0 },
  },
  { _id: false },
);

/** A privately stored upload (ID document): no public URL is ever saved. */
export const PrivateFileSchema = new Schema(
  {
    publicId: { type: String, required: true },
    bytes: { type: Number, default: 0 },
    format: { type: String, default: "" },
    width: { type: Number, default: 0 },
    height: { type: Number, default: 0 },
  },
  { _id: false },
);
