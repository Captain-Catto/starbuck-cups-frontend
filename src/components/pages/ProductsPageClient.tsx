"use client";

import { Suspense } from "react";
import { useProducts } from "@/hooks/useProducts";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/routing";
import { ProductsFilters } from "@/components/products/ProductsFilters";
import { ProductsToolbar } from "@/components/products/ProductsToolbar";
import { ProductsContent } from "@/components/products/ProductsContent";
import { Cart } from "@/components/ui/Cart";
import type { CapacityRange, Category, Color, Capacity, Product } from "@/types";
import { exitWithGhost } from "@/lib/motion";
import { listingPagePath } from "@/lib/products-query";

const BASE_PATH = "/products";

interface InitialPaginationData {
  totalPages: number;
  limit: number;
  totalItems: number;
}

interface ProductsPageClientProps {
  initialProducts?: Product[];
  initialPaginationData?: InitialPaginationData | null;
  initialQueryKey?: string;
  initialCategories?: Category[];
  initialColors?: Color[];
  initialCapacities?: Capacity[];
  /** Visible h1 of the listing. */
  heading?: string;
  /** Page the server rendered (1, or n on the /page/n routes). */
  initialPage?: number;
}

const EMPTY_PRODUCTS: Product[] = [];
const EMPTY_CATEGORIES: Category[] = [];
const EMPTY_COLORS: Color[] = [];
const EMPTY_CAPACITIES: Capacity[] = [];

export default function ProductsPageClient(props: ProductsPageClientProps) {
  return (
    <Suspense fallback={null}>
      <ProductsPageClientContent {...props} />
    </Suspense>
  );
}

function ProductsPageClientContent({
  initialProducts = EMPTY_PRODUCTS,
  initialPaginationData = null,
  initialQueryKey,
  initialCategories = EMPTY_CATEGORIES,
  initialColors = EMPTY_COLORS,
  initialCapacities = EMPTY_CAPACITIES,
  heading,
  initialPage = 1,
}: ProductsPageClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    categories,
    colors,
    capacities,
    searchQuery,
    debouncedSearchQuery,
    selectedCategory,
    selectedColor,
    capacityRange,
    showFilters,
    sortBy,
    currentPage,
    hasActiveFilters,
    setSearchQuery,
    setSelectedCategory,
    setSelectedColor,
    setCapacityRange,
    setShowFilters,
    setSortBy,
    setCurrentPage,
    updateURL,
    debouncedUpdateURL,
    clearFilters,
  } = useProducts({
    initialCategories,
    initialColors,
    initialCapacities,
    searchParams,
    initialPage,
    basePath: BASE_PATH,
  });

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
    debouncedUpdateURL({ search: value, page: 1 });
  };

  // Category selection navigates to dedicated landing page /category/[slug]
  const handleCategoryChange = (value: string) => {
    if (value) {
      router.push(`/category/${value}`);
    } else {
      setSelectedCategory("");
      setCurrentPage(1);
      updateURL({ category: "", page: 1 });
    }
  };

  const handleColorChange = (value: string) => {
    setSelectedColor(value);
    setCurrentPage(1);
    updateURL({ color: value, page: 1 });
  };

  const handleCapacityRangeChange = (range: CapacityRange) => {
    setCapacityRange(range);
    setCurrentPage(1);
    debouncedUpdateURL({
      minCapacity: range.min > 0 ? range.min : undefined,
      maxCapacity: range.max < 9999 ? range.max : undefined,
      page: 1,
    });
  };

  const handleSortChange = (value: string) => {
    setSortBy(value);
    setCurrentPage(1);
    updateURL({ sort: value, page: 1 });
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    updateURL({ page });
  };

  const handleToggleFilters = () => {
    setShowFilters(!showFilters);
  };

  const handleRemoveSearch = () => {
    setSearchQuery("");
    setCurrentPage(1);
    updateURL({ search: "", page: 1 });
  };

  const handleRemoveCategory = () => {
    setSelectedCategory("");
    setCurrentPage(1);
    updateURL({ category: "", page: 1 });
  };

  const handleRemoveColor = () => {
    setSelectedColor("");
    setCurrentPage(1);
    updateURL({ color: "", page: 1 });
  };

  const handleRemoveCapacity = () => {
    setCapacityRange({ min: 0, max: 9999 });
    setCurrentPage(1);
    updateURL({ minCapacity: undefined, maxCapacity: undefined, page: 1 });
  };

  const handleRemoveSort = () => {
    setSortBy("featured");
    setCurrentPage(1);
    updateURL({ sort: "featured", page: 1 });
  };

  const handleClearAllFilters = () => {
    clearFilters();
  };

  const useInitialServerData = !hasActiveFilters && currentPage === initialPage;
  // Unfiltered pages have a server-rendered URL (/products/page/n) the pagination can link to.
  const getPageHref = hasActiveFilters
    ? undefined
    : (page: number) => listingPagePath(BASE_PATH, page);

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      <div className="container mx-auto px-4 pt-20 pb-4 md:px-6 lg:px-8 md:pt-24 md:pb-8">
        {showFilters && (
          <div
            aria-hidden="true"
            ref={exitWithGhost}
            className="motion-backdrop fixed inset-0 bg-zinc-950 bg-opacity-50 z-40 lg:hidden"
            onClick={() => setShowFilters(false)}
          />
        )}

        <div className="flex flex-col lg:flex-row gap-8">
          <ProductsFilters
            categories={categories}
            colors={colors}
            capacities={capacities}
            searchQuery={searchQuery}
            selectedCategory={selectedCategory}
            selectedColor={selectedColor}
            capacityRange={capacityRange}
            sortBy={sortBy}
            showFilters={showFilters}
            hasActiveFilters={hasActiveFilters}
            onSearchChange={handleSearchChange}
            onCategoryChange={handleCategoryChange}
            onColorChange={handleColorChange}
            onCapacityRangeChange={handleCapacityRangeChange}
            onSortChange={handleSortChange}
            onToggleFilters={handleToggleFilters}
            onClearFilters={clearFilters}
          />

          <div className="lg:w-full">
            <ProductsToolbar
              hasActiveFilters={hasActiveFilters}
              onToggleFilters={handleToggleFilters}
            />

            <ProductsContent
              searchQuery={searchQuery}
              debouncedSearchQuery={debouncedSearchQuery}
              selectedCategory={selectedCategory}
              selectedColor={selectedColor}
              capacityRange={capacityRange}
              sortBy={sortBy}
              currentPage={currentPage}
              categories={categories}
              colors={colors}
              onPageChange={handlePageChange}
              onRemoveSearch={handleRemoveSearch}
              onRemoveCategory={handleRemoveCategory}
              onRemoveColor={handleRemoveColor}
              onRemoveCapacity={handleRemoveCapacity}
              onRemoveSort={handleRemoveSort}
              onClearAll={handleClearAllFilters}
              initialProducts={initialProducts}
              initialPaginationData={
                useInitialServerData ? initialPaginationData : undefined
              }
              initialQueryKey={useInitialServerData ? initialQueryKey : undefined}
              getPageHref={getPageHref}
              heading={heading}
            />
          </div>
        </div>
      </div>

      <Cart />
    </div>
  );
}
