import "server-only";
import { decryptAadhaar } from "@/lib/aadhaar-crypto";
import { Registration } from "@/models/Registration";
import { Student } from "@/models/Student";

/**
 * Decrypts the stored full Aadhaar number of a registration or student ("" if
 * only the last 4 digits exist). A student without their own copy falls back to
 * the registration they were enrolled from, when the last 4 digits match.
 * No auth check here: callers must verify the admin first.
 */
export async function loadFullAadhaar(kind: "student" | "registration", id: string): Promise<string> {
  if (!/^[a-f0-9]{24}$/i.test(id)) return "";
  if (kind === "registration") {
    const r = await Registration.findById(id).select("+aadhaarEnc").lean();
    return decryptAadhaar(r?.aadhaarEnc) ?? "";
  }
  const st = await Student.findById(id).select("aadhaarEnc aadhaarLast4").lean();
  if (!st) return "";
  const own = decryptAadhaar(st.aadhaarEnc);
  if (own) return own;
  const r = await Registration.findOne({ student: st._id }).sort({ createdAt: -1 }).select("aadhaarEnc aadhaarLast4").lean();
  return r && (!st.aadhaarLast4 || r.aadhaarLast4 === st.aadhaarLast4) ? (decryptAadhaar(r.aadhaarEnc) ?? "") : "";
}
