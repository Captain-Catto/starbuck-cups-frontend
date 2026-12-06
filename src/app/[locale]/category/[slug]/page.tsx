import type { Metadata } from "next";
import { getApiUrl } from "@/lib/server-api";
import CategoryListingPage, {
  getCategoryListingMetadata,
} from "@/components/pages/CategoryListingPage";

export const revalidate = 3600;
export const dynamicParams = true;
// Same as /products: CategoryPageClient calls useSearchParams(), which in a plain ISR page makes
// Next skip server rendering of the whole product list (the HTML had no cards; they appeared only
// after the JS loaded). force-static renders it with empty search params instead; useProducts
// applies the real URL after hydration.
export const dynamic = "force-static";

export async function generateStaticParams() {
  try {
    const res = await fetch(getApiUrl("categories/public"), {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    const data = await res.json();
    const items: Array<{ slug: string }> = data.data?.items ?? [];
    const locales = ["vi", "en", "zh"];
    return locales.flatMap((locale) =>
      items.map(({ slug }) => ({ locale, slug }))
    );
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; locale: string }>;
}): Promise<Metadata> {
  const { slug, locale } = await params;
  return getCategoryListingMetadata(slug, locale);
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string; locale: string }>;
}) {
  const { slug, locale } = await params;
  return <CategoryListingPage slug={slug} locale={locale} />;
}
