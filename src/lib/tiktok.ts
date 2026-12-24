import { unstable_cache } from "next/cache";

const VIDEO_ID_RE = /\/(?:video|v|embed(?:\/v2)?|player\/v1)\/(\d{8,})/;

export function isTikTokUrl(url?: string | null): boolean {
  return !!url && /(^|\.)tiktok\.com$/i.test(safeHost(url));
}

function safeHost(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

/**
 * Video id of a TikTok link. Full links (tiktok.com/@shop/video/123…) carry it; the short links
 * the shop pastes (vt.tiktok.com/ZS…) redirect to a full link, so the redirect is followed once
 * and the result cached for a week. Returns null when the link can't be resolved (deleted video,
 * TikTok down); the page then just links to TikTok.
 */
const resolveShortLink = unstable_cache(
  async (url: string): Promise<string | null> => {
    try {
      const res = await fetch(url, {
        redirect: "manual",
        headers: { "User-Agent": "Mozilla/5.0 (compatible; HasronBot/1.0)" },
        signal: AbortSignal.timeout(4000),
        cache: "no-store",
      });
      const location = res.headers.get("location") ?? "";
      return location.match(VIDEO_ID_RE)?.[1] ?? null;
    } catch {
      return null;
    }
  },
  ["tiktok-video-id"],
  { revalidate: 7 * 24 * 3600 }
);

export async function getTikTokVideoId(url?: string | null): Promise<string | null> {
  if (!url || !isTikTokUrl(url)) return null;
  const direct = url.match(VIDEO_ID_RE)?.[1];
  if (direct) return direct;
  return resolveShortLink(url);
}
