"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { connectDB } from "@/lib/mongodb";
import { clearSessionCookie, createSessionCookie } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validation";
import { Admin } from "@/models/Admin";

export type LoginState = { error?: string; email?: string } | undefined;

// Compared against when the email is unknown, so timing does not reveal valid emails.
const DUMMY_HASH = bcrypt.hashSync("timing-safe-placeholder", 10);

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  const email = String(formData.get("email") ?? "").slice(0, 120);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid details", email };

  const ip = await clientIp();
  const byIp = rateLimit(`login-ip:${ip}`, 20, 15 * 60_000);
  const byEmail = rateLimit(`login-email:${parsed.data.email}`, 8, 15 * 60_000);
  if (!byIp.ok || !byEmail.ok) {
    return { error: "Too many sign-in attempts. Please wait 15 minutes and try again.", email };
  }

  if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 32) {
    return { error: "Server is missing AUTH_SECRET. See README → Environment.", email };
  }

  let admin;
  try {
    await connectDB();
    admin = await Admin.findOne({ email: parsed.data.email }).select("+passwordHash email name");
  } catch (err) {
    console.error("[login]", err);
    return { error: "Cannot reach the database. Please try again shortly.", email };
  }

  const valid = await bcrypt.compare(parsed.data.password, admin?.passwordHash ?? DUMMY_HASH);
  if (!admin || !valid) return { error: "Incorrect email or password.", email };

  admin.lastLoginAt = new Date();
  await admin.save();
  await createSessionCookie({ sub: String(admin._id), email: admin.email, name: admin.name });

  const next = String(formData.get("next") ?? "");
  redirect(next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin");
}

export async function logoutAction() {
  await clearSessionCookie();
  redirect("/admin/login");
}
