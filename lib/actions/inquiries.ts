"use server";
import type { ActionResult } from "@/types";
import { refresh } from "next/cache";
import { inquiryUpdateSchema } from "@/lib/validation";
import { Inquiry } from "@/models/Inquiry";
import { adminAction, assertId, parse } from "./_helpers";

export async function updateInquiry(id: string, input: unknown) {
  return adminAction(async (): Promise<ActionResult> => {
    const data = parse(inquiryUpdateSchema, input);
    const $set: Record<string, unknown> = {};
    if (data.status) $set.status = data.status;
    if (data.notes !== undefined) $set.notes = data.notes;
    await Inquiry.updateOne({ _id: assertId(id) }, { $set });
    refresh();
    return { ok: true, message: "Inquiry updated" };
  });
}

export async function deleteInquiry(id: string) {
  return adminAction(async (): Promise<ActionResult> => {
    await Inquiry.deleteOne({ _id: assertId(id) });
    refresh();
    return { ok: true, message: "Inquiry deleted" };
  });
}
