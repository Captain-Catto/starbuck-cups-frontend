import { useState } from "react";
import { Search, SlidersHorizontal, Pin, Flame } from "lucide-react";
import type { Color, Capacity, Category } from "@/types";

interface ProductFilters {
  search: string;
  category: string;
  color: string;
  minCapacity: string;
  maxCapacity: string;
  status: "all" | "active" | "inactive" | "low_stock" | "pinned" | "featured";
  sortBy: string;
  sortOrder: "asc" | "desc";
}

const QUICK_FILTERS = [
  {
    value: "pinned",
    label: "Đã ghim",
    Icon: Pin,
    activeClass: "border-yellow-400 bg-yellow-400/15 text-yellow-300",
  },
  {
    value: "featured",
    label: "Hot",
    Icon: Flame,
    activeClass: "border-orange-500 bg-orange-500/15 text-orange-300",
  },
] as const;

interface ProductsFiltersProps {
  filters: ProductFilters;
  categories: Category[];
  colors: Color[];
  capacities: Capacity[];
  onFilterChange: (field: keyof ProductFilters, value: string) => void;
}

export function ProductsFilters({
  filters,
  categories,
  colors,
  capacities,
  onFilterChange,
}: ProductsFiltersProps) {
  // On phones only the search box is visible; the rest sits behind a toggle.
  const [showMore, setShowMore] = useState(false);
  const activeCount = [
    filters.category,
    filters.color,
    filters.minCapacity,
    filters.maxCapacity,
    filters.status !== "all" ? filters.status : "",
  ].filter(Boolean).length;

  return (
    <div className="mb-0 rounded-lg bg-gray-800 p-3 shadow-sm sm:mb-6 sm:p-6">
      <div className="space-y-3 sm:space-y-4">
        {/* Row 1: Search */}
        <div className="grid grid-cols-1 gap-3 sm:gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 size-4" />
            <input aria-label="Tìm kiếm sản phẩm..."
              type="text"
              placeholder="Tìm kiếm sản phẩm..."
              value={filters.search}
              onChange={(e) => onFilterChange("search", e.target.value)}
              className="w-full pl-10 pr-4 py-3 sm:py-2.5 border border-gray-600 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-gray-500 bg-gray-700 text-white placeholder-gray-400"
            />
          </div>
          {/* Quick filters, always visible (phones too): one tap instead of the status menu. */}
          <div className="flex flex-wrap gap-2">
            {QUICK_FILTERS.map(({ value, label, Icon, activeClass }) => {
              const active = filters.status === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onFilterChange("status", active ? "all" : value)}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors ${
                    active
                      ? activeClass
                      : "border-gray-600 bg-gray-700 text-gray-200 hover:border-gray-400 hover:text-white"
                  }`}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  {label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setShowMore((v) => !v)}
            aria-expanded={showMore}
            className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-gray-600 bg-gray-700 text-sm text-white md:hidden"
          >
            <SlidersHorizontal className="size-4" />
            {showMore ? "Ẩn bộ lọc" : "Bộ lọc & sắp xếp"}
            {activeCount > 0 && (
              <span className="rounded-full bg-white px-1.5 text-xs text-black">
                {activeCount}
              </span>
            )}
          </button>
        </div>

        <div className={`${showMore ? "block" : "hidden"} md:block space-y-3 sm:space-y-4`}>
        {/* Row 2: Category, Color, Capacity Range */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 sm:gap-4">
          {/* Category Filter */}
          <select aria-label="Select option"
            value={filters.category}
            onChange={(e) => onFilterChange("category", e.target.value)}
            className="w-full px-3 py-2.5 border border-gray-600 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-gray-500 bg-gray-700 text-white"
          >
            <option value="">Tất cả danh mục</option>
            {Array.isArray(categories) &&
              categories.map((category) => (
                <option key={category.id} value={category.slug}>
                  {category.name}
                </option>
              ))}
          </select>

          {/* Color Filter */}
          <select aria-label="Select option"
            value={filters.color}
            onChange={(e) => onFilterChange("color", e.target.value)}
            className="w-full px-3 py-2.5 border border-gray-600 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-gray-500 bg-gray-700 text-white"
          >
            <option value="">Tất cả màu sắc</option>
            {Array.isArray(colors) &&
              colors.map((color) => (
                <option key={color.id} value={color.slug}>
                  {color.name}
                </option>
              ))}
          </select>

          {/* Min Capacity Input */}
          <div>
            <input aria-label="Min"
              type="number"
              placeholder="Min"
              value={filters.minCapacity}
              onChange={(e) => onFilterChange("minCapacity", e.target.value)}
              className="w-full px-3 py-2 border border-gray-600 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-gray-500 bg-gray-700 text-white placeholder-gray-400"
              min="0"
            />
          </div>

          {/* Max Capacity Input */}
          <div>
            <input aria-label="9999"
              type="number"
              placeholder="9999"
              value={filters.maxCapacity}
              onChange={(e) => onFilterChange("maxCapacity", e.target.value)}
              className="w-full px-3 py-2 border border-gray-600 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-gray-500 bg-gray-700 text-white placeholder-gray-400"
              min="0"
            />
          </div>

          {/* Capacity Keyword Selector */}
          <div>
            <select aria-label="Select option"
              value=""
              onChange={(e) => {
                if (e.target.value) {
                  onFilterChange("minCapacity", e.target.value);
                  onFilterChange("maxCapacity", e.target.value);
                }
              }}
              className="w-full px-3 py-2 border border-gray-600 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-gray-500 bg-gray-700 text-white"
            >
              <option value="">Chọn dung tích cụ thể</option>
              {Array.isArray(capacities) &&
                capacities.map((capacity) => (
                  <option key={capacity.id} value={capacity.volumeMl}>
                    {capacity.name}
                  </option>
                ))}
            </select>
          </div>
        </div>

        {/* Row 3: Status, Sort */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
          {/* Status Filter */}
          <select aria-label="Select option"
            value={filters.status}
            onChange={(e) =>
              onFilterChange(
                "status",
                e.target.value as ProductFilters["status"]
              )
            }
            className="w-full px-3 py-2.5 border border-gray-600 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-gray-500 bg-gray-700 text-white"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang hoạt động</option>
            <option value="inactive">Không hoạt động</option>
            <option value="low_stock">Sắp hết hàng</option>
            <option value="pinned">Đã ghim</option>
            <option value="featured">Hot</option>
          </select>

          {/* Sort Filter */}
          <select aria-label="Select option"
            value={`${filters.sortBy}-${filters.sortOrder}`}
            onChange={(e) => {
              const [sortBy, sortOrder] = e.target.value.split("-");
              onFilterChange("sortBy", sortBy);
              onFilterChange("sortOrder", sortOrder as "asc" | "desc");
            }}
            className="w-full px-3 py-2.5 border border-gray-600 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-gray-500 bg-gray-700 text-white"
          >
            <option value="createdAt-desc">Mới nhất</option>
            <option value="createdAt-asc">Cũ nhất</option>
            <option value="name-asc">Tên A-Z</option>
            <option value="name-desc">Tên Z-A</option>
            <option value="unitPrice-desc">Giá cao → thấp</option>
            <option value="unitPrice-asc">Giá thấp → cao</option>
            <option value="stockQuantity-desc">Tồn kho nhiều → ít</option>
            <option value="stockQuantity-asc">Tồn kho ít → nhiều</option>
            <option value="updatedAt-desc">Cập nhật mới nhất</option>
            <option value="updatedAt-asc">Cập nhật cũ nhất</option>
            <option value="hotLevel-desc">Độ hot cao → thấp</option>
            <option value="hotLevel-asc">Độ hot thấp → cao</option>
          </select>
        </div>
        </div>
      </div>
    </div>
  );
}
