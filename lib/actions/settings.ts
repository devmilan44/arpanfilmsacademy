"use server";
import type { ActionResult } from "@/types";
import { updateTag } from "next/cache";
import { settingsSchema, socialSchema } from "@/lib/validation";
import { normalizeMobile } from "@/lib/phone";
import { destroyAsset, isOwnCloudinaryUrl } from "@/lib/cloudinary";
import { TAGS } from "@/lib/data/public";
import { WebsiteSettings } from "@/models/WebsiteSettings";
import { adminAction, parse } from "./_helpers";

export async function saveSettings(input: unknown) {
  return adminAction(async (): Promise<ActionResult> => {
    const data = parse(settingsSchema, input);
    if (!isOwnCloudinaryUrl(data.logoUrl)) return { ok: false, error: "Please upload the logo using the uploader." };
    const existing = await WebsiteSettings.findOne({ key: "site" }).select("logoPublicId").lean();
    if (existing?.logoPublicId && existing.logoPublicId !== data.logoPublicId) {
      await destroyAsset(existing.logoPublicId, "image");
    }
    await WebsiteSettings.updateOne(
      { key: "site" },
      { $set: { ...data, phone: data.phone ? normalizeMobile(data.phone) : "" } },
      { upsert: true },
    );
    updateTag(TAGS.settings);
    return { ok: true, message: "Website settings saved" };
  });
}

export async function saveSocial(input: unknown) {
  return adminAction(async (): Promise<ActionResult> => {
    const data = parse(socialSchema, input);
    await WebsiteSettings.updateOne(
      { key: "site" },
      { $set: { ...data, whatsapp: data.whatsapp ? normalizeMobile(data.whatsapp) : "" } },
      { upsert: true },
    );
    updateTag(TAGS.settings);
    return { ok: true, message: "Social links saved" };
  });
}
