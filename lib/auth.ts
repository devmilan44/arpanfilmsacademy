import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { Types } from "mongoose";
import { connectDB } from "./mongodb";
import { SESSION_COOKIE } from "./constants";
import { SESSION_MAX_AGE, signSession, verifySession, type SessionPayload } from "./session";
import { Admin } from "@/models/Admin";

export type CurrentAdmin = { id: string; email: string; name: string };

export async function createSessionCookie(payload: SessionPayload) {
  const token = await signSession(payload);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function clearSessionCookie() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** Verifies the cookie AND that the admin still exists in the database. */
export async function getCurrentAdmin(): Promise<CurrentAdmin | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  // Checking the token's expiry reads the clock: make that happen at request time,
  // not while Next.js prerenders the page (cookies() can resolve during runtime prefetch).
  await io();
  const session = await verifySession(token);
  if (!session || !Types.ObjectId.isValid(session.sub)) return null;
  await connectDB();
  const admin = await Admin.findById(session.sub).select("email name").lean();
  if (!admin) return null;
  return { id: String(admin._id), email: admin.email, name: admin.name };
}

/** For pages: redirect to the login screen when not signed in. */
export async function requireAdminPage(): Promise<CurrentAdmin> {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

export class UnauthorizedError extends Error {
  constructor() {
    super("Your session has expired. Please sign in again.");
  }
}

/** For server actions and route handlers. */
export async function requireAdmin(): Promise<CurrentAdmin> {
  const admin = await getCurrentAdmin();
  if (!admin) throw new UnauthorizedError();
  return admin;
}
