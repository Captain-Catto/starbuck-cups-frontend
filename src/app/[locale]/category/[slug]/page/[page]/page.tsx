// /category/[slug]/page/[page]: page n of a category's unfiltered listing, server-rendered so
// crawlers can reach every product through the pagination links (see /products/page/[page]).
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CategoryListingPage, {
  getCategoryListingMetadata,
} from "@/components/pages/CategoryListingPage";
import { parseListingPage } from "@/lib/listing-data";

export const revalidate = 3600;
export const dynamic = "force-static";
export const dynamicParams = true;

// Rendered on first visit, then served from the ISR cache.
export async function generateStaticParams() {
  return [];
}

type Params = Promise<{ locale: string; slug: string; page: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug, page } = await params;
  const pageNumber = parseListingPage(page);
  return pageNumber ? getCategoryListingMetadata(slug, locale, pageNumber) : {};
}

export default async function CategoryPaginatedPage({ params }: { params: Params }) {
  const { locale, slug, page } = await params;
  const pageNumber = parseListingPage(page);
  if (!pageNumber) notFound();
  return <CategoryListingPage slug={slug} locale={locale} page={pageNumber} />;
}
