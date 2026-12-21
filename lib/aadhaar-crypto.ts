import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/*
 * Full Aadhaar numbers are stored encrypted (AES-256-GCM) – never as plain text –
 * so a database leak or backup doesn't expose them. The key lives only in the
 * AADHAAR_ENCRYPTION_KEY environment variable (64 hex characters = 32 bytes).
 * Keep a safe copy of it: without the key the stored numbers can't be read.
 */

function key(): Buffer | null {
  const hex = process.env.AADHAAR_ENCRYPTION_KEY?.trim() ?? "";
  return /^[0-9a-f]{64}$/i.test(hex) ? Buffer.from(hex, "hex") : null;
}

export function aadhaarEncryptionEnabled() {
  return key() !== null;
}

/** "v1.<iv>.<tag>.<ciphertext>" (base64url), or "" when no key is configured. */
export function encryptAadhaar(digits: string): string {
  const k = key();
  if (!k) console.error("[aadhaar] AADHAAR_ENCRYPTION_KEY is not set (64 hex chars): only the last 4 digits are saved.");
  if (!k || !/^\d{12}$/.test(digits)) return "";
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", k, iv);
  const ct = Buffer.concat([c.update(digits, "utf8"), c.final()]);
  return ["v1", iv, c.getAuthTag(), ct].map((x) => (typeof x === "string" ? x : x.toString("base64url"))).join(".");
}

/** The 12 digits, or null if missing, tampered with or the key is wrong. */
export function decryptAadhaar(value: string | null | undefined): string | null {
  const k = key();
  const parts = (value ?? "").split(".");
  if (!k || parts.length !== 4 || parts[0] !== "v1") return null;
  try {
    const [, iv, tag, ct] = parts.map((p) => Buffer.from(p, "base64url"));
    const d = createDecipheriv("aes-256-gcm", k, iv);
    d.setAuthTag(tag);
    const out = Buffer.concat([d.update(ct), d.final()]).toString("utf8");
    return /^\d{12}$/.test(out) ? out : null;
  } catch {
    return null;
  }
}
