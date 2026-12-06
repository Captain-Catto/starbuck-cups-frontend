import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL || "https://hasron.vn";

  return {
    rules: [
      {
        userAgent: "*",
        // /api/image serves every product image (cards, og:image, JSON-LD), so it must stay
        // crawlable for Google Images and product results; the longer Allow wins over "/api/".
        // /_next/ is not blocked: Google needs the CSS/JS chunks to render the pages.
        allow: ["/", "/api/image"],
        disallow: ["/admin", "/api/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
