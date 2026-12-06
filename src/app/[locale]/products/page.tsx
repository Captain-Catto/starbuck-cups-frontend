import type { Metadata } from "next";
import ProductsListingPage, {
  getProductsListingMetadata,
} from "@/components/pages/ProductsListingPage";

export const revalidate = 3600;
export const dynamic = "force-static";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return getProductsListingMetadata(locale);
}

export default async function ProductsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return <ProductsListingPage locale={locale} />;
}
