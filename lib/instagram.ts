/**
 * Instagram helpers.
 *
 * Instagram does not offer reliable, key-less thumbnails for reels (oEmbed now
 * needs a Meta app token), so we never depend on them. We only parse the URL to
 * build the official embed URL, and let the admin upload an optional cover.
 */
const IG_RE =
  /^https?:\/\/(?:www\.|m\.)?instagram\.com\/(?:[A-Za-z0-9_.]+\/)?(reel|reels|p|tv)\/([A-Za-z0-9_-]{5,40})\/?(?:\?.*)?$/i;

export function parseInstagramUrl(url: string): { kind: string; shortcode: string; canonical: string } | null {
  const m = (url || "").trim().match(IG_RE);
  if (!m) return null;
  const kind = m[1].toLowerCase() === "reels" ? "reel" : m[1].toLowerCase();
  const shortcode = m[2];
  return { kind, shortcode, canonical: `https://www.instagram.com/${kind}/${shortcode}/` };
}

export function instagramEmbedUrl(canonical: string) {
  const p = parseInstagramUrl(canonical);
  if (!p) return null;
  return `https://www.instagram.com/${p.kind}/${p.shortcode}/embed/`;
}

const IG_ANYWHERE_RE =
  /https?:\/\/(?:www\.|m\.)?instagram\.com\/(?:[A-Za-z0-9_.]+\/)?(reel|reels|p|tv)\/([A-Za-z0-9_-]{5,40})/i;

/**
 * Accepts either a reel link or Instagram's full "Embed" code
 * (<blockquote class="instagram-media" … data-instgrm-permalink="…">) and
 * returns the clean canonical link, or null if no reel/post link is found.
 */
export function extractInstagramUrl(input: string): string | null {
  const text = (input || "").trim();
  if (!text) return null;
  const direct = parseInstagramUrl(text);
  if (direct) return direct.canonical;
  const m = text.match(IG_ANYWHERE_RE);
  if (!m) return null;
  return parseInstagramUrl(m[0])?.canonical ?? null;
}
