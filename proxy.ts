import { NextResponse, type NextRequest } from "next/server";
import { verifySession } from "@/lib/session";
import { SESSION_COOKIE } from "@/lib/constants";

/**
 * Optimistic gate for the admin area. Every admin page, server action and
 * API route ALSO verifies the session against the database.
 */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  // The login page decides itself (with a DB check) whether to skip ahead.
  if (pathname === "/admin/login") return NextResponse.next();

  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!session) {
    const url = new URL("/admin/login", req.url);
    if (pathname !== "/admin") url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
