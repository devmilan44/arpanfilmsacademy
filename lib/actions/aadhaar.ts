"use server";
import { z } from "zod";
import { requireAdmin, UnauthorizedError } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { loadFullAadhaar } from "@/lib/aadhaar-full";

/** Reveals a stored full Aadhaar number to a signed-in admin (on request, never in page data). */
export async function revealAadhaar(
  kind: "student" | "registration",
  id: string,
): Promise<{ ok: true; number: string } | { ok: false; error: string }> {
  try {
    await requireAdmin();
    const k = z.enum(["student", "registration"]).parse(kind);
    await connectDB();
    const number = await loadFullAadhaar(k, String(id));
    return number ? { ok: true, number } : { ok: false, error: "Only the last 4 digits are stored for this person." };
  } catch (err) {
    if (err instanceof UnauthorizedError) return { ok: false, error: err.message };
    return { ok: false, error: "Could not load the Aadhaar number." };
  }
}
