// Server component behind /category/[slug] and /category/[slug]/page/[page].
import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import CategoryPageClient from "@/components/pages/CategoryPageClient";
import ProductsPageSkeleton from "@/components/ui/ProductsPageSkeleton";
import { categoryTitleName, generateSEO, siteConfig } from "@/lib/seo";
import {
  getCategory,
  getListingProducts,
  getFilterCategories,
  getFilterColors,
  getFilterCapacities,
} from "@/lib/listing-data";
import { listingPagePath } from "@/lib/products-query";

function plainText(html?: string): string {
  return (html ?? "")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function getCategoryListingMetadata(
  slug: string,
  locale: string,
  page = 1
): Promise<Metadata> {
  const [t, tSeo, category] = await Promise.all([
    getTranslations({ locale, namespace: "categoryPage" }),
    getTranslations({ locale, namespace: "seo" }),
    getCategory(slug, locale),
  ]);
  const categoryName =
    category?.name || slug.replace(/-/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
  const pageSuffix = page > 1 ? ` - ${tSeo("pageSuffix", { page })}` : "";

  const descriptionFallback = t("metaDescriptionFallback", { name: categoryName });
  const description = category?.description
    ? plainText(category.description).slice(0, 160)
    : descriptionFallback;

  const keywords = [
    categoryName,
    `${categoryName} starbucks`,
    `${categoryName} starbucks chính hãng`,
    "starbucks",
    "ly starbucks",
    "cốc starbucks",
    tSeo("siteKeywords"),
  ]
    .filter(Boolean)
    .join(", ");

  const titleName = categoryTitleName(categoryName, locale);

  return generateSEO({
    title: `${titleName}${pageSuffix}`,
    description,
    keywords,
    locale,
    shortTitle: true,
    // Categories have no translations (name, description and the listed products are all
    // Vietnamese), so the en/zh copies canonicalise to the Vietnamese page.
    contentLocales: ["vi"],
    openGraph: {
      title: `${titleName}${pageSuffix} | ${siteConfig.name}`,
      description,
      image: `${siteConfig.url}/images/placeholder.webp`,
      url: listingPagePath(`/category/${slug}`, page),
      type: "website",
    },
  });
}

export default async function CategoryListingPage({
  slug,
  locale,
  page = 1,
}: {
  slug: string;
  locale: string;
  page?: number;
}) {
  setRequestLocale(locale);

  // All data fetched in parallel — zero waterfalls
  const [
    category,
    { products, pagination, queryKey },
    tSeo,
    categories,
    colors,
    capacities,
  ] = await Promise.all([
    getCategory(slug, locale),
    getListingProducts({ locale, category: slug, page }),
    getTranslations({ locale, namespace: "seo" }),
    getFilterCategories(locale),
    getFilterColors(locale),
    getFilterCapacities(locale),
  ]);

  if (!category) notFound();
  // A page past the end has nothing of its own to show.
  if (page > 1 && (!pagination || page > pagination.totalPages || products.length === 0)) {
    notFound();
  }

  const cleanDescription = plainText(category.description);
  const heading =
    page > 1 ? `${category.name} - ${tSeo("pageSuffix", { page })}` : category.name;

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      <Suspense fallback={<ProductsPageSkeleton />}>
        <CategoryPageClient
          categorySlug={slug}
          categoryName={category.name}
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

      {/* Category description: in the HTML for search engines, visually hidden for customers.
          First page only, so the paginated pages don't repeat it. */}
      {page === 1 && cleanDescription && (
        <div className="sr-only">
          <p>{cleanDescription}</p>
        </div>
      )}
    </div>
  );
}
