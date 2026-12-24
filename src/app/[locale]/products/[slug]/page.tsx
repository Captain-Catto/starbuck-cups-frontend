import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getApiUrl } from "@/lib/server-api";
import { convertDriveUrl } from "@/utils/googleDriveHelper";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { Cart } from "@/components/ui/Cart";
import ProductClient from "@/components/ProductClient";
import {
  generateSEO,
  getTranslatedLocales,
  productTitleName,
  searchFriendlyName,
} from "@/lib/seo";
import { sanitizeHtml } from "@/lib/sanitize-html";
import { getRelatedProducts } from "@/lib/listing-data";
import { getTikTokVideoId } from "@/lib/tiktok";
import type { Product } from "@/types";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; locale: string }>;
}): Promise<Metadata> {
  const { slug, locale } = await params;
  // All three versions (cached fetches shared with the other locales' pages) to tell which
  // locales are really translated; the others canonicalise to the Vietnamese page.
  const [t, vi, en, zh] = await Promise.all([
    getTranslations({ locale, namespace: "productDetail" }),
    getProduct(slug, "vi"),
    getProduct(slug, "en"),
    getProduct(slug, "zh"),
  ]);

  const localeKey = locale as "vi" | "en" | "zh";
  const product = { vi, en, zh }[localeKey] ?? vi;
  const contentLocales = getTranslatedLocales({ vi, en, zh });
  const translation = product?.translations?.[localeKey];
  const productName = translation?.metaTitle || product?.name ||
    slug.replace(/-/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
  // Names use the shop's shorthand ("SB x Stanley") and emoji; search titles spell out
  // "Starbucks" and add it when the name has none. A metaTitle set in the admin is used as is.
  const searchName = translation?.metaTitle || searchFriendlyName(productName);
  const titleName = translation?.metaTitle || productTitleName(productName);

  const categories =
    product?.productCategories
      ?.map((pc) => pc.category.name)
      .join(", ") || "";

  const colors =
    product?.productColors
      ?.map((pc) => pc.color.name)
      .join(", ") || "";

  let description: string;
  if (translation?.metaDescription) {
    description = translation.metaDescription.slice(0, 160);
  } else if (product) {
    const parts = [searchFriendlyName(product.name)];
    if (categories) parts.push(categories);
    if (colors) parts.push(colors);
    const suffix =
      locale === "en"
        ? "Authentic Starbucks. In stock, express delivery nationwide."
        : locale === "zh"
        ? "正品星巴克。现货，全国快速配送。"
        : "Starbucks chính hãng. Sẵn hàng, ship hỏa tốc toàn quốc.";
    description = `${parts.join(" · ")} — ${suffix}`.slice(0, 160);
  } else {
    description = t("metaDescription", { name: productName });
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://hasron.vn";
  const rawOgImage = product?.productImages?.[0]?.url ?? null;

  const capacity = product?.capacity?.name || "";

  const keywords = [
    productName,
    categories,
    colors,
    capacity,
    "starbucks",
    "ly starbucks",
    "cốc starbucks",
    "starbucks cups",
    "ly starbuck chính hãng",
    "mua ly starbucks",
  ]
    .filter(Boolean)
    .join(", ");

  const ogImageUrl = rawOgImage
    ? `${siteUrl}/api/image?url=${encodeURIComponent(convertDriveUrl(rawOgImage))}&w=1200&q=85&f=jpeg`
    : `${siteUrl}/images/placeholder.webp`;

  const ogTitleSuffix: Record<string, string> = {
    vi: "Mua ly Starbucks chính hãng",
    en: "Authentic Starbucks Cups",
    zh: "正品星巴克杯",
  };

  return generateSEO({
    title: titleName,
    description,
    keywords,
    locale,
    contentLocales,
    // Product names are long; the full "| H's shoucangpu - Collectible Gift Shop" suffix pushed
    // titles to ~80 chars and Google cut them off.
    shortTitle: true,
    openGraph: {
      title: `${searchName} - ${ogTitleSuffix[locale] ?? ogTitleSuffix.vi}`,
      description,
      image: ogImageUrl,
      url: `/products/${slug}`,
      type: "website",
    },
  });
}

const PRELOAD_WIDTHS = [256, 320, 384, 456, 512, 640, 750, 828, 960, 1080, 1200];

function buildPreloadSrcSet(rawUrl: string): string {
  const converted = convertDriveUrl(rawUrl);
  return PRELOAD_WIDTHS.map(
    (w) => `/api/image?url=${encodeURIComponent(converted)}&w=${w}&q=75&f=webp ${w}w`
  ).join(", ");
}

export const revalidate = 3600;
export const dynamicParams = true;

// No product page is rendered at build time: an empty list makes each page render on its first
// visit and then serve from the ISR cache (revalidate above). Pre-rendering every product in all
// three locales made each build generate ~1 100 pages (minutes of build, ~800 MB in .next).
export async function generateStaticParams() {
  return [];
}

async function getProduct(slug: string, locale: string): Promise<Product | null> {
  try {
    const response = await fetch(
      `${getApiUrl(`products/public/${slug}`)}?locale=${encodeURIComponent(locale)}`,
      { next: { revalidate: 3600, tags: ["products"] }, signal: AbortSignal.timeout(8000) }
    );
    if (!response.ok) return null;
    const data = await response.json();
    const product: Product | null = data.data || null;
    // Sanitize here so ProductClient can inject the HTML without bundling
    // DOMPurify on the client.
    if (product?.description) {
      product.description = sanitizeHtml(product.description);
    }
    return product;
  } catch {
    return null;
  }
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string; locale: string }>;
}) {
  const { slug, locale } = await params;
  setRequestLocale(locale);

  const [product, t, tProduct] = await Promise.all([
    getProduct(slug, locale),
    getTranslations({ locale, namespace: "common" }),
    getTranslations({ locale, namespace: "productDetail" }),
  ]);

  if (!product) notFound();

  const [relatedProducts, tiktokVideoId] = await Promise.all([
    getRelatedProducts(product, locale),
    getTikTokVideoId(product.productUrl),
  ]);

  const firstImageUrl = product.productImages?.reduce(
    (firstImage, image) => (image.order < firstImage.order ? image : firstImage),
    product.productImages[0]
  )?.url;

  return (
    <>
      {/* Preload the main gallery image so browser starts fetching before JS hydration (LCP) */}
      {firstImageUrl && (
        <link
          rel="preload"
          as="image"
          imageSrcSet={buildPreloadSrcSet(firstImageUrl)}
          imageSizes="(max-width: 1024px) 100vw, calc(50vw - 2rem)"
        />
      )}
    <div className="min-h-screen bg-zinc-950 text-white">
      {/* The header is 73px tall and, during a seasonal theme, a 16px string of lights or lanterns hangs under it:
          pt-20 plus the row's own top padding keeps the breadcrumb clear of both. */}
      <div className="pt-20">
        <div className="container mx-auto px-4 pt-3 pb-3 md:p-4">
          <Breadcrumb
            items={[
              { label: t("home"), href: "/" },
              { label: t("products"), href: "/products" },
              { label: product.name },
            ]}
          />
        </div>
      </div>

      <div className="container mx-auto px-4 pb-8">
        <ProductClient
          product={product}
          relatedTitle={tProduct("youMayLike")}
          relatedProducts={relatedProducts}
          tiktokVideoId={tiktokVideoId}
        />
      </div>

      <Cart />
    </div>
    </>
  );
}
