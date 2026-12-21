"use client";
/**
 * Turns an e-Aadhaar PDF into a JPG in the browser (pdf.js), so:
 * - password-protected e-Aadhaar files work (the student types the password once),
 * - only an image is uploaded, which the admin can open without any password.
 */
export class PdfPasswordError extends Error {
  constructor(public incorrect: boolean) {
    super(incorrect ? "Incorrect password" : "Password required");
  }
}

export const PDF_MAX_BYTES = 10 * 1024 * 1024;
const MAX_PAGES = 2;
const TARGET_WIDTH = 1700; // px per page: sharp enough to read the card text

type PdfJs = typeof import("pdfjs-dist");
let pdfjs: Promise<PdfJs> | null = null;
function loadPdfJs() {
  pdfjs ??= import("pdfjs-dist").then((m) => {
    m.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
    return m;
  });
  return pdfjs;
}

export function isPdf(file: File) {
  return file.type === "application/pdf" || /\.pdf$/i.test(file.name);
}

/** Renders the first page(s) of a PDF into one JPG file. Throws PdfPasswordError when locked. */
export async function pdfToJpeg(file: File, password?: string): Promise<File> {
  const { getDocument, PasswordResponses } = await loadPdfJs();
  const data = new Uint8Array(await file.arrayBuffer());
  const task = getDocument({ data, password: password || undefined });
  let doc;
  try {
    doc = await task.promise;
  } catch (err) {
    const e = err as { name?: string; code?: number };
    if (e?.name === "PasswordException") {
      void task.destroy();
      throw new PdfPasswordError(e.code === PasswordResponses.INCORRECT_PASSWORD);
    }
    void task.destroy();
    throw new Error("This PDF couldn't be opened. Please upload the e-Aadhaar PDF downloaded from UIDAI, or photos of your card.");
  }

  try {
    const count = Math.min(doc.numPages, MAX_PAGES);
    const canvases: HTMLCanvasElement[] = [];
    for (let i = 1; i <= count; i++) {
      const page = await doc.getPage(i);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: TARGET_WIDTH / base.width });
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas, canvasContext: ctx, viewport }).promise;
      canvases.push(canvas);
    }
    // Stack the pages into one image.
    const out = document.createElement("canvas");
    out.width = Math.max(...canvases.map((c) => c.width));
    out.height = canvases.reduce((h, c) => h + c.height, 0);
    const octx = out.getContext("2d")!;
    octx.fillStyle = "#fff";
    octx.fillRect(0, 0, out.width, out.height);
    let y = 0;
    for (const c of canvases) {
      octx.drawImage(c, 0, y);
      y += c.height;
    }
    const blob = await new Promise<Blob | null>((r) => out.toBlob(r, "image/jpeg", 0.9));
    if (!blob) throw new Error("Could not convert the PDF. Please upload photos of your card instead.");
    return new File([blob], file.name.replace(/\.pdf$/i, "") + ".jpg", { type: "image/jpeg" });
  } finally {
    void task.destroy();
  }
}
