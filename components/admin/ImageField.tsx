"use client";
import { UploadDropzone } from "@/components/forms/UploadDropzone";

/** Admin image picker backed by Cloudinary. Value is `{ url, publicId }` ("" when empty). */
export function ImageField({
  url,
  publicId,
  onChange,
  label = "Upload image",
  onBusyChange,
}: {
  url: string;
  publicId: string;
  onChange: (v: { url: string; publicId: string }) => void;
  label?: string;
  onBusyChange?: (b: boolean) => void;
}) {
  return (
    <UploadDropzone
      kind="admin-image"
      label={label}
      compact
      value={url ? { url, publicId } : null}
      onChange={(v) => onChange(v ? { url: v.url, publicId: v.publicId } : { url: "", publicId: "" })}
      onBusyChange={onBusyChange}
    />
  );
}
