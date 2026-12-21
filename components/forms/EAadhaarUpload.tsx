"use client";
/* eslint-disable @next/next/no-img-element -- local preview of the converted page */
import { useEffect, useRef, useState } from "react";
import { CircleCheck, FileText, KeyRound, LoaderCircle, RefreshCw, Trash2 } from "lucide-react";
import { useCloudinaryUpload } from "@/hooks/useCloudinaryUpload";
import { PDF_MAX_BYTES, PdfPasswordError, isPdf, pdfToJpeg } from "@/lib/pdf-render";
import { cn, formatBytes } from "@/lib/utils";
import { Input } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import type { DropzoneValue } from "./UploadDropzone";

/**
 * e-Aadhaar PDF upload. The PDF is opened in the browser (asking for its
 * password when locked), turned into a JPG and uploaded privately.
 */
export function EAadhaarUpload({
  value,
  onChange,
  onBusyChange,
  error,
}: {
  value: DropzoneValue;
  onChange: (v: DropzoneValue) => void;
  onBusyChange?: (busy: boolean) => void;
  error?: string;
}) {
  const { state, upload, reset } = useCloudinaryUpload("aadhaar");
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<File | null>(null); // locked PDF waiting for its password
  const [password, setPassword] = useState("");
  const [pwError, setPwError] = useState("");
  const [converting, setConverting] = useState(false);
  const [localError, setLocalError] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);

  const uploading = state.status === "checking" || state.status === "uploading";
  const busy = converting || uploading;
  const busyRef = useRef(onBusyChange);
  useEffect(() => {
    busyRef.current = onBusyChange;
  });
  useEffect(() => {
    busyRef.current?.(busy || Boolean(pending));
  }, [busy, pending]);
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  async function convertAndUpload(file: File, pw?: string) {
    setConverting(true);
    setLocalError("");
    setPwError("");
    let jpg: File;
    try {
      jpg = await pdfToJpeg(file, pw);
    } catch (err) {
      setConverting(false);
      if (err instanceof PdfPasswordError) {
        setPending(file);
        if (err.incorrect) setPwError("That password didn't work. Check the capital letters and birth year.");
        return;
      }
      setPending(null);
      setLocalError((err as Error).message);
      return;
    }
    setConverting(false);
    setPending(null);
    setPassword("");
    const url = URL.createObjectURL(jpg);
    setPreview(url);
    const asset = await upload(jpg);
    if (asset) onChange({ publicId: asset.publicId, url: asset.url, previewUrl: url });
  }

  function unlock() {
    if (pending && password.trim() && !converting) void convertAndUpload(pending, password.trim());
  }

  function pick(file?: File) {
    if (!file || busy) return;
    reset();
    onChange(null);
    setPending(null);
    setPassword("");
    if (!isPdf(file)) {
      setLocalError("Please choose the e-Aadhaar PDF file, or switch to “Card photos” above.");
      return;
    }
    if (file.size > PDF_MAX_BYTES) {
      setLocalError(`This PDF is ${formatBytes(file.size)}. Maximum is ${formatBytes(PDF_MAX_BYTES)}.`);
      return;
    }
    void convertAndUpload(file);
  }

  const shownError = localError || (state.status === "error" ? state.error : "") || error;

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="sr-only"
        aria-label="Upload e-Aadhaar PDF"
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {value ? (
        <div className="flex items-center gap-4 rounded-2xl border border-ok/30 bg-ok/[0.05] p-3">
          <div className="h-20 w-14 shrink-0 overflow-hidden rounded-lg bg-white">
            {value.previewUrl && <img src={value.previewUrl} alt="" className="h-full w-full object-cover object-top" />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-sm font-medium text-ok">
              <CircleCheck className="h-4 w-4" /> e-Aadhaar uploaded
            </p>
            <p className="mt-0.5 text-xs text-mist">Saved as an image. No password needed later.</p>
          </div>
          <div className="flex gap-1">
            <button type="button" onClick={() => inputRef.current?.click()} className="grid h-9 w-9 place-items-center rounded-full text-mist hover:bg-white/5 hover:text-paper" aria-label="Replace file">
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
      ) : pending ? (
        <div className="rounded-2xl border border-gold/30 bg-gold/[0.05] p-4 sm:p-5">
          <p className="flex items-center gap-2 text-sm font-medium text-paper">
            <KeyRound className="h-4 w-4 text-gold" /> This PDF is password protected
          </p>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-mist">
            The password is the <b className="text-paper">first 4 letters of your name in CAPITALS</b> followed by your{" "}
            <b className="text-paper">year of birth</b>, e.g. <span className="font-mono text-gold-soft">RIYA2003</span>.
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <Input
              type="password"
              autoComplete="off"
              aria-label="e-Aadhaar PDF password"
              placeholder="PDF password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setPwError("");
              }}
              invalid={Boolean(pwError)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault(); // don't submit the registration form
                  unlock();
                }
              }}
              className="h-11 sm:max-w-56"
              autoFocus
            />
            <Button type="button" size="md" loading={converting} disabled={!password.trim()} onClick={unlock}>
              Unlock &amp; upload
            </Button>
            <Button type="button" variant="ghost" size="md" onClick={() => setPending(null)}>
              Cancel
            </Button>
          </div>
          {pwError && (
            <p role="alert" className="mt-2 text-[12.5px] text-danger">
              {pwError}
            </p>
          )}
          <p className="mt-2 text-[11.5px] text-smoke">The password is used only on this device to open the file. It isn&apos;t sent or saved.</p>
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
            pick(e.dataTransfer.files?.[0]);
          }}
          className={cn(
            "flex w-full flex-col items-center justify-center rounded-2xl border border-dashed px-5 py-8 text-center transition-colors",
            drag ? "border-gold bg-gold/5" : "border-line-strong bg-coal/60 hover:border-gold/50",
            shownError && "border-danger/60",
          )}
        >
          {busy ? (
            <div className="w-full max-w-xs">
              <LoaderCircle className="mx-auto h-6 w-6 animate-spin text-gold" />
              <p className="mt-3 text-sm text-paper">
                {converting ? "Reading PDF…" : `Uploading… ${state.status === "uploading" ? state.progress : 0}%`}
              </p>
              {preview && !converting && (
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-gold transition-[width] duration-300" style={{ width: `${Math.max(4, state.status === "uploading" ? state.progress : 4)}%` }} />
                </div>
              )}
            </div>
          ) : (
            <>
              <span className="grid h-12 w-12 place-items-center rounded-full bg-gold/10 text-gold">
                <FileText className="h-5 w-5" />
              </span>
              <p className="mt-3 text-sm font-medium text-paper">Upload e-Aadhaar PDF</p>
              <p className="mt-1 text-[12px] text-smoke">The PDF downloaded from UIDAI / mAadhaar · max {formatBytes(PDF_MAX_BYTES)}</p>
            </>
          )}
        </button>
      )}
      {shownError && !pending && (
        <p role="alert" className="mt-2 text-[12.5px] text-danger">
          {shownError}
        </p>
      )}
    </div>
  );
}
