/**
 * Phone helpers. Numbers are stored in E.164-like form (`+919876543210`).
 * Indian 10-digit mobiles are assumed when no country code is given.
 */
export function normalizeMobile(input: string): string | null {
  const raw = (input || "").trim();
  if (!raw) return null;
  const hasPlus = raw.startsWith("+");
  let digits = raw.replace(/\D/g, "");

  if (!hasPlus) {
    if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
    if (digits.length === 10) {
      return /^[6-9]\d{9}$/.test(digits) ? `+91${digits}` : null;
    }
    if (digits.length === 12 && digits.startsWith("91")) {
      return /^91[6-9]\d{9}$/.test(digits) ? `+${digits}` : null;
    }
    return null;
  }

  if (digits.startsWith("91")) {
    return /^91[6-9]\d{9}$/.test(digits) ? `+${digits}` : null;
  }
  return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : null;
}

export function isValidMobile(input: string) {
  return normalizeMobile(input) !== null;
}

/** Digits only, as required by wa.me links. */
export function waDigits(phone: string) {
  return (normalizeMobile(phone) ?? phone).replace(/\D/g, "");
}

export function waLink(phone: string, text?: string) {
  const digits = waDigits(phone);
  if (!digits) return "";
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function formatMobile(phone: string) {
  const n = normalizeMobile(phone);
  if (!n) return phone;
  if (n.startsWith("+91") && n.length === 13) {
    return `+91 ${n.slice(3, 8)} ${n.slice(8)}`;
  }
  return n;
}
