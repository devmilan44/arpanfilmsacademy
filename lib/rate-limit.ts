import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";

/**
 * Fixed-window in-memory rate limiter.
 * Good for a single server / long-lived instance. On serverless platforms each
 * instance keeps its own counters, so pair it with CAPTCHA (enabled) or swap
 * this module for a shared store such as Upstash Redis.
 */
type Bucket = { count: number; resetAt: number };
const store: Map<string, Bucket> =
  ((globalThis as Record<string, unknown>).__afaRate as Map<string, Bucket>) ?? new Map();
(globalThis as Record<string, unknown>).__afaRate = store;

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  if (store.size > 5000) {
    for (const [k, b] of store) if (b.resetAt <= now) store.delete(k);
  }
  const bucket = store.get(key);
  if (!bucket || bucket.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1, retryAfter: 0 };
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    return { ok: false, remaining: 0, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  return { ok: true, remaining: limit - bucket.count, retryAfter: 0 };
}

export async function clientIp() {
  const h = await headers();
  const fwd = h.get("x-forwarded-for");
  return (fwd?.split(",")[0] || h.get("x-real-ip") || "unknown").trim();
}

/** We never store raw IPs — only a salted hash for abuse investigation. */
export function hashIp(ip: string) {
  return createHash("sha256")
    .update(`${process.env.AUTH_SECRET ?? ""}:${ip}`)
    .digest("hex")
    .slice(0, 32);
}
