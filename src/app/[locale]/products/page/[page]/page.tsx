// /products/page/[page]: page n of the unfiltered listing, server-rendered so crawlers can reach
// every product through the pagination links (the in-page pagination switches pages client-side
// with "?page=n", whose HTML is always page 1).
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductsListingPage, {
  getProductsListingMetadata,
} from "@/components/pages/ProductsListingPage";
import { parseListingPage } from "@/lib/listing-data";

export const revalidate = 3600;
export const dynamic = "force-static";
export const dynamicParams = true;

// Rendered on first visit, then served from the ISR cache.
export async function generateStaticParams() {
  return [];
}

type Params = Promise<{ locale: string; page: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, page } = await params;
  const pageNumber = parseListingPage(page);
  return pageNumber ? getProductsListingMetadata(locale, pageNumber) : {};
}

export default async function ProductsPaginatedPage({ params }: { params: Params }) {
  const { locale, page } = await params;
  const pageNumber = parseListingPage(page);
  if (!pageNumber) notFound();
  return <ProductsListingPage locale={locale} page={pageNumber} />;
}
