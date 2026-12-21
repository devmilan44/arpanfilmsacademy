"use client";
import { useCallback, useRef, useState } from "react";
import { UPLOAD_LIMITS, isVideoKind, videoMaxSecondsFor, type UploadKind } from "@/lib/constants";
import { formatBytes } from "@/lib/utils";
import { VideoTooLongError, compressVideo } from "@/lib/video-compress";

export type UploadedAsset = {
  publicId: string;
  url: string;
  duration?: number;
  bytes: number;
  format: string;
  width?: number;
  height?: number;
};

type State =
  | { status: "idle" }
  | { status: "checking" }
  | { status: "compressing"; progress: number }
  | { status: "uploading"; progress: number }
  | { status: "done"; asset: UploadedAsset }
  | { status: "error"; error: string };


function extOf(name: string) {
  return name.split(".").pop()?.toLowerCase() ?? "";
}

/** Reads a video's duration locally before uploading. */
export function readVideoDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.preload = "metadata";
    v.muted = true;
    const done = (d: number) => {
      URL.revokeObjectURL(url);
      resolve(d);
    };
    v.onloadedmetadata = () => done(Number.isFinite(v.duration) ? v.duration : NaN);
    v.onerror = () => done(NaN); // some formats (e.g. HEVC .mov) can't be read by every browser
    setTimeout(() => done(NaN), 8000);
    v.src = url;
  });
}

export function validateFile(file: File, kind: UploadKind): string | null {
  const video = isVideoKind(kind);
  const ext = extOf(file.name);
  const allowedExt: readonly string[] = video ? UPLOAD_LIMITS.videoFormats : UPLOAD_LIMITS.imageFormats;
  const allowedMime: readonly string[] = video ? UPLOAD_LIMITS.videoMime : UPLOAD_LIMITS.imageMime;
  if (!allowedExt.includes(ext) && !allowedMime.includes(file.type)) {
    return video ? "Please choose a video file (MP4, MOV, WEBM…)." : "Please choose an image (JPG, PNG, WEBP).";
  }
  // Videos are compressed in the browser first, so large originals are fine.
  const max = video ? UPLOAD_LIMITS.videoSourceMaxBytes : UPLOAD_LIMITS.imageMaxBytes;
  if (file.size > max) return `File is too large (${formatBytes(file.size)}). Maximum is ${formatBytes(max)}.`;
  if (file.size === 0) return "This file is empty.";
  return null;
}

export function useCloudinaryUpload(kind: UploadKind) {
  const [state, setState] = useState<State>({ status: "idle" });
  const xhrRef = useRef<XMLHttpRequest | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    xhrRef.current?.abort();
    setState({ status: "idle" });
  }, []);

  const upload = useCallback(
    async (original: File): Promise<UploadedAsset | null> => {
      let file = original;
      const invalid = validateFile(file, kind);
      if (invalid) {
        setState({ status: "error", error: invalid });
        return null;
      }

      setState({ status: "checking" });
      let localDuration: number | undefined;
      if (isVideoKind(kind)) {
        const d = await readVideoDuration(file);
        if (Number.isFinite(d)) {
          localDuration = d;
          const max = videoMaxSecondsFor(kind);
          if (d > max + 0.5) {
            setState({ status: "error", error: `Your video is ${Math.round(d)}s long. Please keep it to ${max / 60} minutes or less.` });
            return null;
          }
        }

        // Compress before uploading (like Instagram / YouTube), so any phone video fits under 100 MB.
        const ctrl = new AbortController();
        abortRef.current?.abort();
        abortRef.current = ctrl;
        setState({ status: "compressing", progress: 0 });
        try {
          const out = await compressVideo(file, {
            maxSeconds: videoMaxSecondsFor(kind),
            signal: ctrl.signal,
            onProgress: (p) => setState({ status: "compressing", progress: Math.round(p * 100) }),
          });
          file = out.file;
          localDuration ??= out.duration;
        } catch (err) {
          if (ctrl.signal.aborted) return null;
          if (err instanceof VideoTooLongError) {
            const max = videoMaxSecondsFor(kind);
            setState({ status: "error", error: `Your video is ${Math.round(err.seconds)}s long. Please keep it to ${max / 60} minutes or less.` });
            return null;
          }
          console.warn("[upload] compression failed, uploading original", err);
        }
        if (ctrl.signal.aborted) return null;
        if (file.size > UPLOAD_LIMITS.videoMaxBytes) {
          setState({
            status: "error",
            error: `This video is ${formatBytes(file.size)} and couldn't be compressed in this browser. Please try Chrome or Edge, or upload a shorter clip.`,
          });
          return null;
        }
      }

      let sig: {
        ok: boolean;
        error?: string;
        cloudName: string;
        apiKey: string;
        timestamp: number;
        signature: string;
        folder: string;
        allowedFormats: string;
        resourceType: string;
        type?: string;
      };
      try {
        const res = await fetch("/api/uploads/sign", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind }),
        });
        sig = await res.json();
        if (!res.ok || !sig.ok) throw new Error(sig.error || "Upload is not available right now.");
      } catch (err) {
        setState({ status: "error", error: (err as Error).message || "Could not start the upload." });
        return null;
      }

      const form = new FormData();
      form.append("file", file);
      form.append("api_key", sig.apiKey);
      form.append("timestamp", String(sig.timestamp));
      form.append("signature", sig.signature);
      form.append("folder", sig.folder);
      form.append("allowed_formats", sig.allowedFormats);
      if (sig.type) form.append("type", sig.type);

      setState({ status: "uploading", progress: 0 });

      return new Promise((resolve) => {
        const xhr = new XMLHttpRequest();
        xhrRef.current = xhr;
        xhr.open("POST", `https://api.cloudinary.com/v1_1/${sig.cloudName}/${sig.resourceType}/upload`);
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) setState({ status: "uploading", progress: Math.round((e.loaded / e.total) * 100) });
        };
        xhr.onload = () => {
          try {
            const data = JSON.parse(xhr.responseText);
            if (xhr.status >= 200 && xhr.status < 300 && data.public_id) {
              const duration = data.duration ?? localDuration;
              if (isVideoKind(kind) && duration && duration > videoMaxSecondsFor(kind) + 1) {
                setState({ status: "error", error: `Video must be ${videoMaxSecondsFor(kind) / 60} minutes or shorter.` });
                return resolve(null);
              }
              const asset: UploadedAsset = {
                publicId: data.public_id,
                url: data.secure_url,
                duration,
                bytes: data.bytes,
                format: data.format,
                width: data.width,
                height: data.height,
              };
              setState({ status: "done", asset });
              return resolve(asset);
            }
            setState({ status: "error", error: data?.error?.message || "Upload failed. Please try again." });
          } catch {
            setState({ status: "error", error: "Upload failed. Please try again." });
          }
          resolve(null);
        };
        xhr.onerror = () => {
          setState({ status: "error", error: "Network error during upload. Please check your connection." });
          resolve(null);
        };
        xhr.onabort = () => resolve(null);
        xhr.send(form);
      });
    },
    [kind],
  );

  return { state, upload, reset };
}
