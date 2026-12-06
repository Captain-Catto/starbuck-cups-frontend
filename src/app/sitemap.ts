import { MetadataRoute } from "next";
import { getApiUrl } from "@/lib/server-api";
import { locales, defaultLocale, type Locale } from "@/i18n/config";
import { getTranslatedLocales } from "@/lib/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://hasron.vn";
  const apiUrl = getApiUrl("");

  // Helper to generate locale-aware URLs
  const getLocalizedUrl = (path: string, locale: string) => {
    if (locale === defaultLocale) {
      return `${baseUrl}${path}`;
    }
    return `${baseUrl}/${locale}${path}`;
  };

  // Helper to generate alternates for a path, between the locales that have their own content
  const getAlternates = (path: string, contentLocales: readonly Locale[] = locales) => {
    if (contentLocales.length < 2) return undefined;
    const languages: Record<string, string> = {};
    for (const locale of contentLocales) {
      languages[locale] = getLocalizedUrl(path, locale);
    }
    languages["x-default"] = getLocalizedUrl(path, defaultLocale);
    return { languages };
  };

  // Static pages with locale variants
  // NOTE: /cart is intentionally excluded — cart pages are user-specific and should not be indexed
  const staticPaths = [
    { path: "", changeFrequency: "daily" as const, priority: 1 },
    { path: "/products", changeFrequency: "daily" as const, priority: 0.9 },
    { path: "/news", changeFrequency: "daily" as const, priority: 0.85 },
    { path: "/contacts", changeFrequency: "monthly" as const, priority: 0.7 },
  ];

  const staticPages: MetadataRoute.Sitemap = staticPaths.flatMap(
    ({ path, changeFrequency, priority }) =>
      locales.map((locale) => ({
        url: getLocalizedUrl(path, locale),
        lastModified: new Date(),
        changeFrequency,
        priority,
        alternates: getAlternates(path),
      }))
  );

  // Fetch dynamic product pages from API (paginated)
  let productPages: MetadataRoute.Sitemap = [];
  const PAGE_SIZE = 100;

  type SitemapProduct = {
    id: string;
    slug: string;
    name?: string;
    description?: string;
    createdAt: string;
    updatedAt?: string;
  };

  // All products in one locale (the API falls back to Vietnamese text when a translation is missing)
  const fetchAllProducts = async (locale: Locale): Promise<SitemapProduct[]> => {
    const fetchPage = (page: number) =>
      fetch(`${apiUrl}/products/public?limit=${PAGE_SIZE}&page=${page}&locale=${locale}`, {
        next: { revalidate: 3600, tags: ["products"] },
        headers: { "User-Agent": "Sitemap Generator" },
      }).then((r) => r.json());

    const firstData = await fetchPage(1);
    if (!firstData.success || !firstData.data?.items) return [];
    const totalPages: number = firstData.data.pagination?.total_pages || firstData.data.totalPages || 1;

    // Fetch remaining pages in parallel
    const remainingData =
      totalPages > 1
        ? await Promise.all(Array.from({ length: totalPages - 1 }, (_, i) => fetchPage(i + 2)))
        : [];

    return [firstData, ...remainingData].flatMap(
      (data) => (data.success && Array.isArray(data.data?.items) ? data.data.items : [])
    );
  };

  try {
    const [viProducts, ...otherLocaleProducts] = await Promise.all([
      fetchAllProducts(defaultLocale),
      ...locales
        .filter((l) => l !== defaultLocale)
        .map((l) => fetchAllProducts(l).catch(() => [] as SitemapProduct[])),
    ]);
    const otherLocales = locales.filter((l) => l !== defaultLocale);
    const byLocale = otherLocales.map(
      (l, i) => [l, new Map(otherLocaleProducts[i].map((p) => [p.id, p]))] as const
    );

    // en/zh URLs only for products that are actually translated; the others are the
    // Vietnamese content under a translated UI and canonicalise to the Vietnamese page.
    productPages = viProducts.flatMap((product) => {
      const contentLocales = getTranslatedLocales({
        vi: product,
        ...Object.fromEntries(byLocale.map(([l, map]) => [l, map.get(product.id) ?? null])),
      });
      const path = `/products/${product.slug}`;
      return contentLocales.map((locale) => ({
        url: getLocalizedUrl(path, locale),
        lastModified: new Date(product.updatedAt || product.createdAt),
        changeFrequency: "weekly" as const,
        priority: 0.8,
        alternates: getAlternates(path, contentLocales),
      }));
    });
  } catch {
    // Fallback to empty array if API fails
  }

  // Fetch category pages
  let categoryPages: MetadataRoute.Sitemap = [];

  try {
    const catRes = await fetch(`${apiUrl}/categories/public?limit=100`, {
      next: { revalidate: 3600 },
      headers: { "User-Agent": "Sitemap Generator" },
    });
    const catData = await catRes.json();

    if (catData.success && Array.isArray(catData.data?.items)) {
      categoryPages = (
        catData.data.items as Array<{
          isActive: boolean;
          slug: string;
          updatedAt?: string;
          createdAt: string;
        }>
      ).reduce<MetadataRoute.Sitemap>(
        (
          pages,
          cat
        ) => {
          if (!cat.isActive) return pages;
          // Vietnamese only: categories have no translations, and their en/zh pages
          // canonicalise to the Vietnamese one.
          pages.push({
            url: getLocalizedUrl(`/category/${cat.slug}`, defaultLocale),
            lastModified: new Date(cat.updatedAt || cat.createdAt),
            changeFrequency: "weekly" as const,
            priority: 0.85,
          });
          return pages;
        },
        []
      );
    }
  } catch {
    // Fallback to empty array if API fails
  }

  // Fetch news pages
  let newsPages: MetadataRoute.Sitemap = [];
  try {
    const newsRes = await fetch(`${apiUrl}/news/public?limit=200`, {
      next: { revalidate: 3600 },
      headers: { "User-Agent": "Sitemap Generator" },
    });
    const newsData = await newsRes.json();
    if (newsData.success && Array.isArray(newsData.data?.items)) {
      newsPages = newsData.data.items.flatMap(
        (news: { slug: string; publishedAt?: string; updatedAt?: string; createdAt: string }) =>
          locales.map((locale) => ({
            url: getLocalizedUrl(`/news/${news.slug}`, locale),
            lastModified: new Date(news.updatedAt || news.publishedAt || news.createdAt),
            changeFrequency: "weekly" as const,
            priority: 0.75,
            alternates: getAlternates(`/news/${news.slug}`),
          }))
      );
    }
  } catch {
    // Fallback to empty array if API fails
  }

  // The news index is noindex while it has no articles, so leave it out until then.
  const listedStaticPages =
    newsPages.length > 0
      ? staticPages
      : staticPages.filter((page) => !/\/news$/.test(page.url));

  return [...listedStaticPages, ...categoryPages, ...productPages, ...newsPages];
}
