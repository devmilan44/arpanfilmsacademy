import "server-only";

/**
 * Cloudflare Turnstile verification.
 * When TURNSTILE_SECRET_KEY is not configured, verification is skipped and the
 * other protections (honeypot, timing check, rate limiting) still apply.
 */
export function captchaEnabled() {
  return Boolean(process.env.TURNSTILE_SECRET_KEY && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);
}

export async function verifyCaptcha(token: string | undefined, ip?: string) {
  if (!captchaEnabled()) return true;
  if (!token) return false;
  try {
    const body = new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY!, response: token });
    if (ip && ip !== "unknown") body.set("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      cache: "no-store",
    });
    const data = (await res.json()) as { success?: boolean };
    return Boolean(data.success);
  } catch {
    return false;
  }
}

/** Basic bot heuristics shared by public forms. */
export function looksLikeBot(input: { website?: string; startedAt?: number }) {
  if (input.website) return true; // honeypot filled
  if (input.startedAt && Date.now() - input.startedAt < 2500) return true; // submitted inhumanly fast
  return false;
}
