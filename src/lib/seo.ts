import { Metadata } from "next";
import { PageSEO, Product } from "@/types";
import { locales, defaultLocale, type Locale } from "@/i18n/config";

export const siteConfig = {
  name: "H's shoucangpu - Collectible Gift Shop",
  /** Title suffix for pages whose own title is long (products), so Google doesn't cut it off. */
  shortName: "H's shoucangpu",
  telephone: "0896686008",
  email: "hasronleung@gmail.com",
  // Same address as the contacts page and footer (messages: contacts.addressLine1-3).
  address: {
    "@type": "PostalAddress",
    streetAddress: "254 Trần Hưng Đạo B",
    addressLocality: "Phường Chợ Lớn",
    addressRegion: "TP. Hồ Chí Minh",
    addressCountry: "VN",
  },
  description:
    "Chuyên ly Starbucks, cốc Starbucks chính hãng các nước. Starbucks Cups, Tumbler, bình giữ nhiệt chính hãng. 95% mẫu hàng sẵn, ship hoả tốc HCM. Quà tặng cao cấp, có dịch vụ gói quà.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://hasron.vn",
  image: "/images/placeholder.webp",
  keywords:
    "starbucks, ly starbucks, ly starbuck, cốc starbucks, cốc starbuck, starbucks cups, starbucks cup, starbuck cups, starbuck cup, cups, tumbler, ly giữ nhiệt, starbucks vietnam, ly starbucks chính hãng, ly starbuck chính hãng, mua ly starbuck, mua ly starbucks, mua cốc starbucks, bình starbucks chính hãng, bình giữ nhiệt starbucks, ly giữ nhiệt starbucks, ly sứ starbucks, ly starbucks giá rẻ, ly starbucks hcm, starbuck vietnam, quà tặng starbucks, ly starbucks chính hãng hcm, cốc starbucks sưu tầm, mua ly starbucks auth, ly starbucks auth, ly starbucks nhập khẩu, ly starbucks limited edition, ly starbucks các nước, tumbler starbucks chính hãng, bình nước starbucks, ly starbucks quà tặng",
};

/**
 * Locales whose version of a product really differs from the Vietnamese one. The API falls back
 * to the Vietnamese name/description when a translation is missing, so an identical name and
 * description means the en/zh page is only Vietnamese content under a translated UI.
 */
export function getTranslatedLocales(
  versions: Partial<Record<Locale, { name?: string; description?: string } | null>>
): Locale[] {
  const vi = versions.vi;
  return locales.filter((l) => {
    if (l === defaultLocale) return true;
    const v = versions[l];
    return !!vi && !!v && (v.name !== vi.name || v.description !== vi.description);
  });
}

// Emoji and the joiners/variation selectors that glue them together. Built with the RegExp
// constructor because the TS target (ES2017) rejects \p{...} in regex literals.
const EMOJI_RE = new RegExp("[\\p{Extended_Pictographic}\\u{FE0F}\\u{200D}]", "gu");
// "SB" as a word of its own ("SB x Stanley", "POKEMON+SB-tag"), not inside another word.
const SB_RE = new RegExp("(?<![\\p{L}\\p{N}])SB(?![\\p{L}\\p{N}])", "gu");
const STARBUCKS_RE = /starbucks/i;

/**
 * A product or category name as people search for it: emoji dropped, and the shop's shorthand
 * "SB" / "ST@RBUCKS" written out as "Starbucks". Only for titles, meta tags and structured data;
 * the name shown on the page stays as entered in the admin.
 */
export function searchFriendlyName(name: string): string {
  return name
    .replace(EMOJI_RE, "")
    .replace(/st@rbucks/gi, "Starbucks")
    .replace(SB_RE, "Starbucks")
    .replace(/\s+/g, " ")
    .trim();
}

/** <title> text for a product: the search-friendly name, with "Starbucks" added if it has none. */
export function productTitleName(name: string): string {
  const clean = searchFriendlyName(name);
  return STARBUCKS_RE.test(clean) ? clean : `${clean} - Starbucks`;
}

const CATEGORY_TITLE_SUFFIX: Record<string, string> = {
  vi: "Starbucks Chính Hãng",
  en: "Authentic Starbucks",
  zh: "正品星巴克",
};

/**
 * A category name for search results and AI tools. Category names are entered in capitals
 * ("LY GIỮ NHIỆT"), which reads as shouting, so an all-caps name becomes Title Case.
 */
export function categoryDisplayName(name: string): string {
  let cased = name;
  if (name === name.toLocaleUpperCase("vi")) {
    cased = name
      .toLocaleLowerCase("vi")
      .replace(new RegExp("(^|[\\s\\-(+/,])(\\p{L})", "gu"), (_m, sep: string, ch: string) =>
        sep + ch.toLocaleUpperCase("vi")
      );
  }
  return searchFriendlyName(cased);
}

/**
 * <title> text for a category: its display name, with "Starbucks Chính Hãng" added when the name
 * doesn't mention Starbucks.
 */
export function categoryTitleName(name: string, locale: string): string {
  const clean = categoryDisplayName(name);
  if (STARBUCKS_RE.test(clean)) return clean;
  const suffix = CATEGORY_TITLE_SUFFIX[locale] ?? CATEGORY_TITLE_SUFFIX.vi;
  // "Ly Giữ Nhiệt Starbucks Chính Hãng" reads naturally; names ending in digits or punctuation
  // ("Sản Phẩm Dưới 700k", "Túi, Ví, Balo...") get a dash instead.
  return new RegExp("^[\\p{L}\\s]+$", "u").test(clean)
    ? `${clean} ${suffix}`
    : `${clean} - ${suffix}`;
}

export function generateSEO(
  seo: Partial<PageSEO> & {
    locale?: string;
    /** Path of the page without locale prefix (e.g. "/cart"); defaults to openGraph.url. */
    path?: string;
    /**
     * Locales that have their own content for this page (default: all). A page in any other
     * locale gets the Vietnamese URL as canonical, and hreflang lists only these locales, so
     * untranslated en/zh copies are not indexed as duplicates.
     */
    contentLocales?: readonly Locale[];
    noIndex?: boolean;
    /** Use the short brand suffix ("| H's shoucangpu") in the <title>. */
    shortTitle?: boolean;
  }
): Metadata {
  const title = seo.title
    ? `${seo.title} | ${seo.shortTitle ? siteConfig.shortName : siteConfig.name}`
    : siteConfig.name;
  const description = seo.description || siteConfig.description;

  const ogLocaleMap: Record<string, string> = {
    vi: "vi_VN",
    en: "en_US",
    zh: "zh_CN",
  };
  const locale = seo.locale || "vi";
  const image = seo.openGraph?.image || siteConfig.image;
  const pathFromSeo = seo.path || seo.openGraph?.url || "/";
  const normalizedPath =
    pathFromSeo.startsWith("http://") || pathFromSeo.startsWith("https://")
      ? new URL(pathFromSeo).pathname
      : pathFromSeo;
  const cleanPath = normalizedPath.startsWith("/") ? normalizedPath : `/${normalizedPath}`;
  const ogLocale = ogLocaleMap[locale] || "vi_VN";

  const buildLocalizedUrl = (targetLocale: Locale) => {
    const prefix = targetLocale === defaultLocale ? "" : `/${targetLocale}`;
    const localizedPath =
      cleanPath === "/" ? `${prefix || "/"}` : `${prefix}${cleanPath}`;
    return new URL(localizedPath, siteConfig.url).toString();
  };

  const contentLocales = seo.contentLocales ?? locales;
  const canonicalLocale = (contentLocales as readonly string[]).includes(locale)
    ? (locale as Locale)
    : defaultLocale;
  const canonicalUrl = seo.canonical || buildLocalizedUrl(canonicalLocale);
  // hreflang only makes sense between real translations; a single version gets none.
  const languages =
    contentLocales.length > 1
      ? {
          ...Object.fromEntries(contentLocales.map((l) => [l, buildLocalizedUrl(l)])),
          "x-default": buildLocalizedUrl(defaultLocale),
        }
      : undefined;

  return {
    title,
    description,
    keywords: seo.keywords || siteConfig.keywords,
    authors: [{ name: siteConfig.name }],
    creator: siteConfig.name,
    publisher: siteConfig.name,
    formatDetection: {
      email: false,
      address: false,
      telephone: false,
    },
    metadataBase: new URL(siteConfig.url),
    alternates: {
      canonical: canonicalUrl,
      ...(languages && { languages }),
    },
    openGraph: {
      title: seo.openGraph?.title || title,
      description: seo.openGraph?.description || description,
      url: canonicalUrl,
      siteName: siteConfig.name,
      images: [
        {
          url: image,
          alt: seo.openGraph?.title || title,
          width: 1200,
          height: 630,
          ...(image.includes('/api/image') || image.includes('lh3.googleusercontent.com')
            ? { type: 'image/jpeg' }
            : image.endsWith('.jpg') || image.endsWith('.jpeg')
            ? { type: 'image/jpeg' }
            : image.endsWith('.png')
            ? { type: 'image/png' }
            : {}),
        },
      ],
      locale: ogLocale,
      type: seo.openGraph?.type || "website",
    },
    twitter: {
      card: "summary_large_image",
      title: seo.openGraph?.title || title,
      description: seo.openGraph?.description || description,
      images: [image],
      creator: "@hasron_leung",
    },
    robots: {
      index: !seo.noIndex,
      follow: true,
      googleBot: {
        index: !seo.noIndex,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    verification: {
      google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
      yandex: process.env.NEXT_PUBLIC_YANDEX_VERIFICATION,
    },
  };
}

export function generateProductStructuredData(product: Product) {
  const cleanDescription = product.description
    ? product.description
        .replace(/<[^>]*>/g, "")
        .replace(/&amp;/g, "&")
        .replace(/&nbsp;/g, " ")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 500)
    : "";

  const productUrl = `${siteConfig.url}/products/${product.slug}`;
  const price = Number(product.unitPrice) || 0;

  // Use /api/image proxy for structured data — returns direct image (no redirect chain)
  // drive.google.com URLs go through 2 hops (303 → 200) which Google may not follow for rich results
  const images = product.productImages?.map((img: { url: string }) => {
    const rawUrl = img.url.startsWith("http") ? img.url : `${siteConfig.url}${img.url}`;
    return `${siteConfig.url}/api/image?url=${encodeURIComponent(rawUrl)}&w=800&q=85`;
  });

  const category =
    product.productCategories
      ?.map((pc: { category: { name: string } }) => pc.category.name)
      .join(", ") || undefined;

  const color =
    product.productColors
      ?.map((pc: { color: { name: string } }) => pc.color.name)
      .join(", ") || undefined;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: searchFriendlyName(product.name),
    ...(cleanDescription && { description: cleanDescription }),
    ...(images?.length && { image: images }),
    url: productUrl,
    sku: product.id,
    brand: {
      "@type": "Brand",
      name: "Starbucks",
    },
    ...(category && { category }),
    ...(color && { color }),
    datePublished: product.createdAt,
    dateModified: product.updatedAt,
    // The shop sells by consultation and every product's unitPrice is 0. An Offer with price 0
    // tells Google the item costs 0 ₫ (shown as such in results), so the Offer is only emitted
    // once a real price is set.
    ...(price > 0 && { offers: {
      "@type": "Offer",
      price: String(price),
      priceCurrency: "VND",
      availability:
        product.stockQuantity > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      url: productUrl,
      seller: {
        "@type": "Organization",
        name: siteConfig.name,
        url: siteConfig.url,
      },
    } }),
  };
}

export function generateBreadcrumbStructuredData(
  items: Array<{ name: string; url: string }>,
  locale?: string
) {
  const localePrefix = locale && locale !== "vi" ? `/${locale}` : "";
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${siteConfig.url}${localePrefix}${item.url}`,
    })),
  };
}

export function generateOrganizationStructuredData() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteConfig.name,
    description: siteConfig.description,
    url: siteConfig.url,
    logo: `${siteConfig.url}/logo.png`,
    email: siteConfig.email,
    telephone: siteConfig.telephone,
    address: siteConfig.address,
    contactPoint: {
      "@type": "ContactPoint",
      telephone: siteConfig.telephone,
      email: siteConfig.email,
      contactType: "customer service",
      availableLanguage: ["Vietnamese", "English", "Chinese"],
    },
    sameAs: [
      "https://www.facebook.com/profile.php?id=61560973846348",
      "https://www.instagram.com/hasron_leung",
    ],
  };
}
