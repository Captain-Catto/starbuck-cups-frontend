// Server-side data for the product listing pages (/products, /category/[slug] and their
// /page/[n] variants). Shared so every variant builds the exact query key the client grid
// recomputes, which lets ProductsGrid reuse the server data instead of fetching again.
import { getApiUrl } from "@/lib/server-api";
import { buildProductsQueryParams } from "@/lib/products-query";
import { PRODUCTS_PAGE_LIMIT } from "@/utils/layoutCalculator";
import type { Category, Color, Capacity, Product } from "@/types";

export interface ListingPagination {
  totalPages: number;
  limit: number;
  totalItems: number;
}

export interface ListingProducts {
  products: Product[];
  pagination: ListingPagination | null;
  queryKey: string;
}

interface ProductsApiResponse {
  success: boolean;
  data?: {
    items?: Product[];
    pagination?: {
      total_pages?: number;
      per_page?: number;
      total_items?: number;
    };
  };
}

/** One page of the default listing (no filters, "featured" sort), optionally in one category. */
export async function getListingProducts({
  locale,
  category = "",
  page = 1,
}: {
  locale: string;
  category?: string;
  page?: number;
}): Promise<ListingProducts> {
  const params = buildProductsQueryParams({
    searchQuery: "",
    selectedCategory: category,
    selectedColor: "",
    capacityRange: { min: 0, max: 9999 },
    sortBy: "featured",
    currentPage: page,
    limit: PRODUCTS_PAGE_LIMIT,
    locale,
  });
  const queryKey = params.toString();

  try {
    const response = await fetch(`${getApiUrl("products/public")}?${queryKey}`, {
      next: { revalidate: 3600, tags: ["products"] },
    });
    if (!response.ok) return { products: [], pagination: null, queryKey };

    const data = (await response.json()) as ProductsApiResponse;
    const products = data.success ? (data.data?.items ?? []) : [];
    const pagination = data.success
      ? {
          totalPages: data.data?.pagination?.total_pages ?? 1,
          limit: data.data?.pagination?.per_page ?? PRODUCTS_PAGE_LIMIT,
          totalItems: data.data?.pagination?.total_items ?? products.length,
        }
      : null;

    return { products, pagination, queryKey };
  } catch {
    return { products: [], pagination: null, queryKey };
  }
}

/**
 * `?locale=en|zh` makes the backend send colour/category/capacity names (and category descriptions) in that
 * language; Vietnamese needs nothing. Part of the URL, so each language is cached separately.
 */
function withLocale(path: string, locale?: string) {
  if (!locale || locale === "vi") return path;
  return `${path}${path.includes("?") ? "&" : "?"}locale=${encodeURIComponent(locale)}`;
}

async function getList<T>(path: string, tags?: string[]): Promise<T[]> {
  try {
    const response = await fetch(getApiUrl(path), {
      next: { revalidate: 3600, ...(tags && { tags }) },
    });
    if (!response.ok) return [];
    const data = await response.json();
    return data.success && Array.isArray(data.data?.items) ? data.data.items : [];
  } catch {
    return [];
  }
}

/** One category by slug, or null when it does not exist. */
export async function getCategory(slug: string, locale?: string): Promise<Category | null> {
  try {
    const response = await fetch(getApiUrl(withLocale(`categories/public/${slug}`, locale)), {
      next: { revalidate: 3600, tags: ["categories"] },
    });
    if (!response.ok) return null;
    const data = await response.json();
    return data.data || null;
  } catch {
    return null;
  }
}

/** Categories for the filter sidebar and the footer. Falls back to [] on error. */
export const getFilterCategories = (locale?: string) => getList<Category>(withLocale("categories/public", locale), ["categories"]);
/** Colors for the filter sidebar. Falls back to [] on error. */
export const getFilterColors = (locale?: string) => getList<Color>(withLocale("colors/public?limit=-1", locale));
/** Capacities for the filter sidebar. Falls back to [] on error. */
export const getFilterCapacities = (locale?: string) => getList<Capacity>(withLocale("capacities/public?limit=-1", locale));

/**
 * Page number from a /page/[n] route segment. Only canonical integers >= 2 are accepted
 * ("1" is the base listing, "02" / "2x" are not valid URLs).
 */
export function parseListingPage(raw: string): number | null {
  if (!/^[1-9]\d{0,3}$/.test(raw)) return null;
  const page = Number(raw);
  return page >= 2 ? page : null;
}

/**
 * "You may like" products for a product page: its neighbours in its first category's listing
 * (same order as the category pages), alternating after/before it. Server-rendered so every
 * product links to the next ones in its category, which gives crawlers a path to all of them;
 * the old client-side fetch (newest in the category) put no links in the HTML and only ever
 * pointed at the newest products.
 */
export async function getRelatedProducts(
  product: Product,
  locale: string,
  count = 10
): Promise<Product[]> {
  const category = product.productCategories?.[0]?.category?.slug;
  if (!category) return [];

  const fetchPage = async (page: number) => {
    const params = buildProductsQueryParams({
      searchQuery: "",
      selectedCategory: category,
      selectedColor: "",
      capacityRange: { min: 0, max: 9999 },
      sortBy: "featured",
      currentPage: page,
      limit: 100,
      locale,
    });
    const response = await fetch(`${getApiUrl("products/public")}?${params.toString()}`, {
      next: { revalidate: 3600, tags: ["products"] },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return (await response.json()) as ProductsApiResponse;
  };

  try {
    const first = await fetchPage(1);
    if (!first.success) return [];
    const totalPages = Math.min(first.data?.pagination?.total_pages ?? 1, 5);
    const rest = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, i) => fetchPage(i + 2))
    );
    const list = [first, ...rest].flatMap((d) => (d.success ? (d.data?.items ?? []) : []));

    const index = list.findIndex((p) => p.id === product.id);
    if (index === -1) {
      return list.filter((p) => p.id !== product.id && p.stockQuantity > 0).slice(0, count);
    }

    const related: Product[] = [];
    for (let step = 1; step < list.length && related.length < count; step++) {
      for (const candidate of [list[(index + step) % list.length], list[(index - step + list.length) % list.length]]) {
        if (
          related.length < count &&
          candidate.id !== product.id &&
          candidate.stockQuantity > 0 &&
          !related.some((p) => p.id === candidate.id)
        ) {
          related.push(candidate);
        }
      }
    }
    return related;
  } catch {
    return [];
  }
}
