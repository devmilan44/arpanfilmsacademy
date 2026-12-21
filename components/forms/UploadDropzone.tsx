"use client";
/* eslint-disable @next/next/no-img-element -- local previews (blob/Cloudinary URLs) */
import { useEffect, useRef, useState } from "react";
import { CircleCheck, Film, ImageIcon, LoaderCircle, RefreshCw, Trash2, UploadCloud } from "lucide-react";
import { useCloudinaryUpload, type UploadedAsset } from "@/hooks/useCloudinaryUpload";
import { UPLOAD_LIMITS, videoMaxSecondsFor, type UploadKind } from "@/lib/constants";
import { cn, formatBytes, formatDuration } from "@/lib/utils";

export type DropzoneValue = { publicId: string; url: string; previewUrl?: string; duration?: number } | null;

export function UploadDropzone({
  kind,
  value,
  onChange,
  onBusyChange,
  error,
  label,
  hint,
  compact,
}: {
  kind: UploadKind;
  value: DropzoneValue;
  onChange: (v: DropzoneValue) => void;
  onBusyChange?: (busy: boolean) => void;
  error?: string;
  label: string;
  hint?: string;
  compact?: boolean;
}) {
  const isVideo = kind.endsWith("video");
  const { state, upload, reset } = useCloudinaryUpload(kind);
  const inputRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const busy = state.status === "checking" || state.status === "compressing" || state.status === "uploading";
  const progress = state.status === "uploading" || state.status === "compressing" ? state.progress : 4;
  const busyText =
    state.status === "checking"
      ? "Checking file…"
      : state.status === "compressing"
        ? `Optimizing video… ${state.progress}%`
        : `Uploading… ${state.status === "uploading" ? state.progress : 0}%`;

  // Report busy changes only. The callback lives in a ref so an inline parent
  // callback (new function every render) can't retrigger this effect in a loop.
  const onBusyRef = useRef(onBusyChange);
  useEffect(() => {
    onBusyRef.current = onBusyChange;
  });
  useEffect(() => {
    onBusyRef.current?.(busy);
  }, [busy]);
  useEffect(() => () => {
    if (localPreview) URL.revokeObjectURL(localPreview);
  }, [localPreview]);

  async function handle(file: File | undefined) {
    if (!file || busy) return;
    const preview = URL.createObjectURL(file);
    setLocalPreview(preview);
    onChange(null);
    const asset: UploadedAsset | null = await upload(file);
    if (asset) onChange({ publicId: asset.publicId, url: asset.url, previewUrl: preview, duration: asset.duration });
  }

  const accept = isVideo ? "video/*" : "image/jpeg,image/png,image/webp,image/heic,image/heif";
  const preview = value?.previewUrl || value?.url;

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="sr-only"
        aria-label={label}
        onChange={(e) => {
          void handle(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {value && preview ? (
        <div className="flex items-center gap-4 rounded-2xl border border-ok/30 bg-ok/[0.05] p-3">
          <div className={cn("relative shrink-0 overflow-hidden rounded-xl bg-black", isVideo ? "h-24 w-16" : "h-16 w-16")}>
            {isVideo ? (
              <video src={preview} className="h-full w-full object-cover" muted playsInline preload="metadata" />
            ) : (
              <img src={preview} alt="" className="h-full w-full object-cover" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-sm font-medium text-ok">
              <CircleCheck className="h-4 w-4" /> Uploaded
            </p>
            {value.duration ? <p className="mt-0.5 text-xs text-mist">Length {formatDuration(value.duration)}</p> : null}
          </div>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="grid h-9 w-9 place-items-center rounded-full text-mist hover:bg-white/5 hover:text-paper"
              aria-label="Replace file"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                reset();
                onChange(null);
              }}
              className="grid h-9 w-9 place-items-center rounded-full text-mist hover:bg-danger/10 hover:text-danger"
              aria-label="Remove file"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            void handle(e.dataTransfer.files?.[0]);
          }}
          className={cn(
            "flex w-full flex-col items-center justify-center rounded-2xl border border-dashed px-5 text-center transition-colors",
            compact ? "py-6" : "py-10",
            drag ? "border-gold bg-gold/5" : "border-line-strong bg-coal/60 hover:border-gold/50",
            (error || state.status === "error") && "border-danger/60",
          )}
        >
          {busy ? (
            <div className="w-full max-w-xs">
              <LoaderCircle className="mx-auto h-6 w-6 animate-spin text-gold" />
              <p className="mt-3 text-sm text-paper">
                {busyText}
              </p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gold transition-[width] duration-300"
                  style={{ width: `${Math.max(4, progress)}%` }}
                />
              </div>
              <p className="mt-2 text-[11.5px] text-smoke">
                {state.status === "compressing"
                  ? "Making it smaller for fast playback. Please keep this page open."
                  : "Please keep this page open."}
              </p>
            </div>
          ) : (
            <>
              <span className="grid h-12 w-12 place-items-center rounded-full bg-gold/10 text-gold">
                {isVideo ? <Film className="h-5 w-5" /> : compact ? <ImageIcon className="h-5 w-5" /> : <UploadCloud className="h-5 w-5" />}
              </span>
              <p className="mt-3 text-sm font-medium text-paper">{label}</p>
              <p className="mt-1 text-[12px] text-smoke">
                {hint ??
                  (isVideo
                    ? `MP4, MOV or WEBM · up to ${videoMaxSecondsFor(kind) / 60} minutes · large videos are compressed automatically`
                    : `JPG, PNG or WEBP · max ${formatBytes(UPLOAD_LIMITS.imageMaxBytes)}`)}
              </p>
            </>
          )}
        </button>
      )}
      {(state.status === "error" || error) && (
        <p role="alert" className="mt-2 text-[12.5px] text-danger">
          {state.status === "error" ? state.error : error}
        </p>
      )}
    </div>
  );
}
