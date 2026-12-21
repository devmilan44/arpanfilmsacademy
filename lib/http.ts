import "server-only";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Same-origin guard for public POST endpoints. We intentionally do not emit
 * CORS headers, so other sites cannot call these APIs from a browser.
 */
export function isSameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin) return true; // non-browser clients; still rate-limited + validated
  try {
    const o = new URL(origin);
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    const allowed = new Set([host, process.env.NEXT_PUBLIC_SITE_URL && new URL(process.env.NEXT_PUBLIC_SITE_URL).host]);
    return allowed.has(o.host);
  } catch {
    return false;
  }
}

export async function readJson<T = unknown>(req: NextRequest, maxBytes = 32_000): Promise<T | null> {
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > maxBytes) return null;
  try {
    const text = await req.text();
    if (text.length > maxBytes) return null;
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export function jsonError(error: string, status = 400, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ ok: false, error, ...extra }, { status });
}
