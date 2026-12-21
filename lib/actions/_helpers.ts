import "server-only";
import { Types } from "mongoose";
import { z } from "zod";
import { requireAdmin, UnauthorizedError } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { fieldErrors } from "@/lib/validation";
import type { ActionResult } from "@/types";

/** Runs an admin-only mutation with auth, DB connection and uniform error handling. */
export async function adminAction(fn: () => Promise<ActionResult>): Promise<ActionResult> {
  try {
    await requireAdmin();
    await connectDB();
    return await fn();
  } catch (err) {
    if (err instanceof UnauthorizedError) return { ok: false, error: err.message };
    if (err instanceof z.ZodError) {
      return { ok: false, error: "Please check the highlighted fields.", fieldErrors: fieldErrors(err) };
    }
    const e = err as { code?: number; message?: string };
    if (e?.code === 11000) return { ok: false, error: "This entry already exists." };
    console.error("[admin action]", err);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

export function assertId(id: string) {
  if (!Types.ObjectId.isValid(id)) throw new Error("Invalid id");
  return new Types.ObjectId(id);
}

export function assertIds(ids: unknown) {
  const parsed = z.array(z.string()).max(500).parse(ids);
  return parsed.map(assertId);
}

export function parse<S extends z.ZodTypeAny>(schema: S, input: unknown): z.infer<S> {
  const r = schema.safeParse(input);
  if (!r.success) throw r.error;
  return r.data;
}
