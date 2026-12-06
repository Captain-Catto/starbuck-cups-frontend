// Server component behind /products and /products/page/[page].
import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import ProductsPageClient from "@/components/pages/ProductsPageClient";
import ProductsPageSkeleton from "@/components/ui/ProductsPageSkeleton";
import { generateBreadcrumbStructuredData, generateSEO } from "@/lib/seo";
import {
  getListingProducts,
  getFilterCategories,
  getFilterColors,
  getFilterCapacities,
} from "@/lib/listing-data";
import { listingPagePath } from "@/lib/products-query";

const BASE_PATH = "/products";

export async function getProductsListingMetadata(
  locale: string,
  page = 1
): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "seo" });
  const title =
    page > 1
      ? `${t("productsPageTitle")} - ${t("pageSuffix", { page })}`
      : t("productsPageTitle");

  return generateSEO({
    title,
    description: t("productsPageDescription"),
    keywords: t("siteKeywords"),
    locale,
    openGraph: {
      title: `${title} | ${t("siteTitle")}`,
      description: t("productsPageDescription"),
      image: "/images/placeholder.webp",
      // Each page is its own canonical URL (/products/page/2 ...), as Google recommends for
      // paginated listings.
      url: listingPagePath(BASE_PATH, page),
      type: "website",
    },
  });
}

export default async function ProductsListingPage({
  locale,
  page = 1,
}: {
  locale: string;
  page?: number;
}) {
  setRequestLocale(locale);

  // All data fetched in parallel — zero waterfalls
  const [
    { products, pagination, queryKey },
    t,
    tCommon,
    categories,
    colors,
    capacities,
  ] = await Promise.all([
    getListingProducts({ locale, page }),
    getTranslations({ locale, namespace: "seo" }),
    getTranslations({ locale, namespace: "common" }),
    getFilterCategories(),
    getFilterColors(),
    getFilterCapacities(),
  ]);

  // A page past the end has nothing of its own to show.
  if (page > 1 && (!pagination || page > pagination.totalPages || products.length === 0)) {
    notFound();
  }

  const breadcrumbJsonLd = generateBreadcrumbStructuredData(
    [
      { name: tCommon("home"), url: "/" },
      { name: tCommon("products"), url: "/products" },
    ],
    locale
  );

  const heading =
    page > 1
      ? `${t("productsIntroTitle")} - ${t("pageSuffix", { page })}`
      : t("productsIntroTitle");

  return (
    <>
      <script type="application/ld+json">
        {JSON.stringify(breadcrumbJsonLd)}
      </script>

      <Suspense fallback={<ProductsPageSkeleton />}>
        <ProductsPageClient
          heading={heading}
          initialPage={page}
          initialProducts={products}
          initialPaginationData={pagination}
          initialQueryKey={queryKey}
          initialCategories={categories}
          initialColors={colors}
          initialCapacities={capacities}
        />
      </Suspense>

      {/* Intro text, visible below the grid (was a visually hidden block). First page only,
          so the paginated pages don't repeat it. */}
      {page === 1 && (
        <section className="bg-zinc-950">
          <div className="container mx-auto px-4 pb-12 md:px-6 lg:px-8">
            <div className="max-w-4xl space-y-3 text-sm leading-relaxed text-zinc-400">
              <p>{t("productsIntroP1")}</p>
              <p>{t("productsIntroP2")}</p>
              <p>{t("productsIntroP3")}</p>
              <p>{t("productsIntroP4")}</p>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
