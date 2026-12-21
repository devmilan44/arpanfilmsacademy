"use client";
/**
 * In-browser video compression (like Instagram / YouTube do before upload).
 *
 * Uses the browser's hardware video encoder (WebCodecs) through mediabunny, so a
 * 1 GB phone clip becomes a ~1080p H.264 MP4 well under Cloudinary's 100 MB cap
 * before a single byte is uploaded. The library is loaded only when needed.
 */
import { UPLOAD_LIMITS } from "./constants";

export const COMPRESSION = {
  /** Aim comfortably below the 100 MB hard cap. */
  targetBytes: 85 * 1024 * 1024,
  /** Longest side of the output (1920 → 1080p for both portrait reels and landscape). */
  maxLongSide: 1920,
  /** Plenty for 1080p social video; keeps short clips small too. */
  maxVideoBitrate: 5_000_000,
  minVideoBitrate: 600_000,
  audioBitrate: 128_000,
  /** Files already this small and ≤1080p are uploaded as-is. */
  skipBelowBytes: 25 * 1024 * 1024,
} as const;

export type CompressOutcome = {
  file: File;
  /** True when the video was re-encoded. */
  compressed: boolean;
  /** Seconds, when it could be read. */
  duration?: number;
};

export class VideoTooLongError extends Error {
  constructor(public seconds: number) {
    super("Video too long");
  }
}

const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);

// Optional WASM codecs, downloaded only by the browsers that actually need them.
let aacLoaded: Promise<void> | null = null;
let ac3Loaded: Promise<void> | null = null;
function loadAacEncoder() {
  aacLoaded ??= import("@mediabunny/aac-encoder").then((m) => m.registerAacEncoder()).catch(() => {});
  return aacLoaded;
}
function loadAc3Decoder() {
  ac3Loaded ??= import("@mediabunny/ac3").then((m) => m.registerAc3Decoder()).catch(() => {});
  return ac3Loaded;
}

export function canCompressInBrowser() {
  return typeof window !== "undefined" && "VideoEncoder" in window && "VideoDecoder" in window;
}

/**
 * Compresses `file` when needed. Falls back to the original file when the browser
 * can't (old browser, unsupported codec); the caller then enforces the size cap.
 */
export async function compressVideo(
  file: File,
  opts: { maxSeconds?: number; onProgress?: (fraction: number) => void; signal?: AbortSignal } = {},
): Promise<CompressOutcome> {
  if (!canCompressInBrowser()) return { file, compressed: false };

  const mb = await import("mediabunny");
  const input = new mb.Input({ source: new mb.BlobSource(file), formats: mb.ALL_FORMATS });
  try {
    const track = await input.getPrimaryVideoTrack().catch(() => null);
    if (!track) return { file, compressed: false };

    const duration = await input.computeDuration().catch(() => NaN);
    if (opts.maxSeconds && Number.isFinite(duration) && duration > opts.maxSeconds + 0.5) {
      throw new VideoTooLongError(duration);
    }
    const dur = Number.isFinite(duration) && duration > 0 ? duration : undefined;

    const w = track.displayWidth;
    const h = track.displayHeight;
    const longSide = Math.max(w, h);
    if (file.size <= COMPRESSION.skipBelowBytes && longSide <= COMPRESSION.maxLongSide) {
      return { file, compressed: false, duration: dur };
    }

    const scale = Math.min(1, COMPRESSION.maxLongSide / longSide);
    const width = even(w * scale);
    const height = even(h * scale);

    // Bitrate: fit the size budget, never exceed a sensible 1080p ceiling, and never
    // go above the source's own bitrate (re-encoding can't add quality).
    const seconds = dur ?? 180;
    const budget = (COMPRESSION.targetBytes * 8) / seconds - COMPRESSION.audioBitrate;
    const sourceBps = (file.size * 8) / seconds;
    const resolutionCap = COMPRESSION.maxVideoBitrate * Math.min(1, (width * height) / (1920 * 1080));

    // Audio: phones and cameras often record 5.1 surround or odd sample rates, which the
    // browser's encoders can't take as-is. Downmix to stereo (like Instagram / YouTube)
    // and pick the first codec + sample rate this browser can actually encode.
    const audioTrack = await input.getPrimaryAudioTrack().catch(() => null);
    let audio: Record<string, unknown> | undefined;
    if (audioTrack) {
      // Dolby Digital (AC-3 / E-AC-3, common on cameras and TV recordings) has no
      // browser decoder anywhere — load the official WASM decoder on demand.
      if ((audioTrack.codec === "ac3" || audioTrack.codec === "eac3") && !(await audioTrack.canDecode())) {
        await loadAc3Decoder();
      }
      if (!(await audioTrack.canDecode())) {
        console.warn("[compress] this browser can't decode the audio track:", audioTrack.codec);
        return { file, compressed: false, duration: dur };
      }

      const numberOfChannels = Math.min(2, audioTrack.numberOfChannels || 2);
      const rates = [...new Set([audioTrack.sampleRate, 48000, 44100].filter((r) => r >= 8000 && r <= 96000))];
      const quality = new mb.Quality({ bitrate: COMPRESSION.audioBitrate });
      const pick = async (codecs: readonly ("aac" | "opus")[]) => {
        for (const codec of codecs) {
          for (const sampleRate of rates) {
            if (await mb.canEncodeAudio(codec, { numberOfChannels, sampleRate, quality })) {
              return { codec, numberOfChannels, sampleRate, quality, forceTranscode: true };
            }
          }
        }
        return undefined;
      };
      audio = await pick(["aac", "opus"]);
      if (!audio) {
        // Older Safari / Firefox can't encode AAC natively — use the official WASM AAC encoder.
        await loadAacEncoder();
        audio = await pick(["aac"]);
      }
      if (!audio) {
        console.warn("[compress] no usable audio encoder in this browser");
        return { file, compressed: false, duration: dur };
      }
    }

    let videoBitrate = Math.max(
      COMPRESSION.minVideoBitrate,
      Math.min(budget * 0.92, resolutionCap, sourceBps * 0.85),
    );

    for (let attempt = 0; attempt < 2; attempt++) {
      if (opts.signal?.aborted) throw new DOMException("Aborted", "AbortError");
      const quality = new mb.Quality({ bitrate: Math.round(videoBitrate) });
      if (!(await mb.canEncodeVideo("avc", { width, height, quality }))) return { file, compressed: false, duration: dur };

      const target = new mb.BufferTarget();
      const output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: "in-memory" }), target });
      const conversion = await mb.Conversion.init({
        input,
        output,
        video: { width, height, fit: "fill", codec: "avc", quality, forceTranscode: true },
        audio,
        showWarnings: false,
      });
      // Any dropped track (e.g. an audio codec this browser can't decode) would silently
      // lose sound or picture — upload the original instead.
      if (!conversion.isValid || conversion.discardedTracks.length) {
        console.warn(
          "[compress] tracks dropped, uploading original:",
          conversion.discardedTracks.map((t) => `${t.track.type}: ${t.reason}`).join(", "),
        );
        return { file, compressed: false, duration: dur };
      }

      const onAbort = () => void conversion.cancel();
      opts.signal?.addEventListener("abort", onAbort, { once: true });
      conversion.onProgress = (p) => opts.onProgress?.(attempt === 0 ? p : Math.min(0.99, p));
      try {
        await conversion.execute();
      } finally {
        opts.signal?.removeEventListener("abort", onAbort);
      }
      if (opts.signal?.aborted) throw new DOMException("Aborted", "AbortError");

      const buffer = target.buffer;
      if (!buffer) return { file, compressed: false, duration: dur };

      if (buffer.byteLength <= UPLOAD_LIMITS.videoMaxBytes) {
        // Keep the original if it was already smaller and within the cap.
        if (buffer.byteLength >= file.size && file.size <= UPLOAD_LIMITS.videoMaxBytes) {
          return { file, compressed: false, duration: dur };
        }
        const name = file.name.replace(/\.[^.]+$/, "") + ".mp4";
        return { file: new File([buffer], name, { type: "video/mp4" }), compressed: true, duration: dur };
      }
      // Encoder overshot — try once more, noticeably lower.
      videoBitrate = Math.max(COMPRESSION.minVideoBitrate, videoBitrate * 0.6);
    }
    return { file, compressed: false, duration: dur };
  } finally {
    input.dispose();
  }
}
