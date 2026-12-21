/**
 * Seeds the database with the first admin, the two courses and default
 * website settings. Safe to run repeatedly — it never overwrites edits.
 *
 *   npm run seed
 *   npm run seed -- --reset-password   (re-hash ADMIN_PASSWORD for ADMIN_EMAIL)
 *
 * No student reviews are created: the site only ever shows genuine reviews.
 */
import { config } from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { Admin } from "../models/Admin";
import { Course } from "../models/Course";
import { WebsiteSettings } from "../models/WebsiteSettings";
import { DEFAULT_COURSES, DEFAULT_SETTINGS } from "../lib/constants";

config({ path: ".env.local" });
config();

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is missing (set it in .env.local)");
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  await Promise.all([Admin.syncIndexes(), Course.syncIndexes(), WebsiteSettings.syncIndexes()]);
  console.log("✓ Connected");

  const email = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    if (password.length < 10) throw new Error("ADMIN_PASSWORD must be at least 10 characters");
    const existing = await Admin.findOne({ email });
    if (!existing) {
      await Admin.create({ email, name: process.env.ADMIN_NAME || "Academy Admin", passwordHash: await bcrypt.hash(password, 12) });
      console.log(`✓ Admin created: ${email}`);
    } else if (process.argv.includes("--reset-password")) {
      existing.passwordHash = await bcrypt.hash(password, 12);
      await existing.save();
      console.log(`✓ Admin password reset: ${email}`);
    } else {
      console.log(`• Admin already exists: ${email}`);
    }
  } else {
    console.log("• ADMIN_EMAIL / ADMIN_PASSWORD not set — skipping admin");
  }

  for (const c of DEFAULT_COURSES) {
    const res = await Course.updateOne({ slug: c.slug }, { $setOnInsert: { ...c, active: true } }, { upsert: true });
    console.log(res.upsertedCount ? `✓ Course created: ${c.title}` : `• Course exists: ${c.title}`);
  }

  const s = await WebsiteSettings.updateOne(
    { key: "site" },
    { $setOnInsert: { key: "site", ...DEFAULT_SETTINGS } },
    { upsert: true },
  );
  console.log(s.upsertedCount ? "✓ Website settings created" : "• Website settings exist");

  await mongoose.disconnect();
  console.log("Done.");
}

main().catch(async (err) => {
  console.error("✗ Seed failed:", err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
