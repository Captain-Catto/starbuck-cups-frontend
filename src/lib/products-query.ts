import type { CapacityRange } from "@/types";

export interface ProductsQueryInput {
  searchQuery: string;
  selectedCategory: string;
  selectedColor: string;
  capacityRange: CapacityRange;
  sortBy: string;
  currentPage: number;
  limit: number;
  locale?: string;
}

function getSortParams(sortBy: string): { field: string; order: string } {
  if (sortBy === "featured") {
    return { field: "isFeatured", order: "desc" };
  }

  if (sortBy === "newest") {
    return { field: "createdAt", order: "desc" };
  }

  if (sortBy === "oldest") {
    return { field: "createdAt", order: "asc" };
  }

  const [field = "createdAt", order = "desc"] = sortBy.split("_");
  return { field, order };
}

export function buildProductsQueryParams({
  searchQuery,
  selectedCategory,
  selectedColor,
  capacityRange,
  sortBy,
  currentPage,
  limit,
  locale,
}: ProductsQueryInput): URLSearchParams {
  const params = new URLSearchParams();

  if (searchQuery) params.append("search", searchQuery);
  if (selectedCategory) params.append("category", selectedCategory);
  if (selectedColor) params.append("color", selectedColor);
  if (capacityRange.min > 0) params.append("minCapacity", `${capacityRange.min}`);
  if (capacityRange.max < 9999) params.append("maxCapacity", `${capacityRange.max}`);

  const { field, order } = getSortParams(sortBy);
  params.append("sortBy", field);
  params.append("sortOrder", order);

  params.append("page", `${currentPage}`);
  params.append("limit", `${limit}`);
  if (locale) params.append("locale", locale);

  return params;
}

/**
 * Crawlable URL of an unfiltered listing page: the base path for page 1, `${basePath}/page/${n}`
 * after that. These routes are server-rendered with page n's products; the in-page pagination
 * itself still switches pages client-side with "?page=n".
 */
export function listingPagePath(basePath: string, page: number): string {
  return page > 1 ? `${basePath}/page/${page}` : basePath;
}
