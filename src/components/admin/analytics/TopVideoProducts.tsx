"use client";

import { MousePointer, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { ProductAnalytics } from "@/hooks/admin/useProductAnalytics";
import { Pagination } from "@/components/ui/Pagination";
import { TikTokIcon } from "@/components/ui/TikTokIcon";

interface TopVideoProductsProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  products: ProductAnalytics[];
  loading?: boolean;
}

const ITEMS_PER_PAGE = 10;

const formatDateTime = (dateString?: string) => {
  if (!dateString) return "Chưa có";
  return new Date(dateString).toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 shadow-lg">
      <h3 className="mb-4 flex items-center gap-2 text-lg font-medium text-white">
        <TikTokIcon className="size-5" />
        Sản phẩm được xem clip nhiều nhất
      </h3>
      {children}
    </div>
  );
}

/** Ranking of products by plays of their TikTok video on the product page. */
export function TopVideoProducts({
  page,
  totalPages,
  onPageChange,
  products,
  loading,
}: TopVideoProductsProps) {
  if (loading) {
    return (
      <Frame>
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-16 bg-gray-700 rounded-lg animate-pulse" />
          ))}
        </div>
      </Frame>
    );
  }

  if (products.length === 0) {
    return (
      <Frame>
        <p className="text-gray-400 text-center py-8">Chưa có ai xem clip sản phẩm</p>
      </Frame>
    );
  }

  return (
    <Frame>
      <div className="space-y-4">
        {products.map((product, index) => (
          <Link
            key={product.productId}
            href={`/products/${product.productSlug || product.productId}`}
            target="_blank"
            className="flex items-center justify-between gap-4 p-4 bg-gray-800/50 border border-gray-700 rounded-lg hover:bg-gray-800 hover:border-gray-600 transition-all"
          >
            <div className="flex min-w-0 items-center gap-x-4">
              <div className="flex shrink-0 items-center justify-center size-8 bg-gray-700 text-white rounded-full text-sm font-medium">
                #{(page - 1) * ITEMS_PER_PAGE + index + 1}
              </div>
              <div className="min-w-0">
                <h4 className="font-medium text-white truncate">
                  {product.productName || `Sản phẩm ${product.productId}`}
                </h4>
                <p className="text-xs text-gray-400">
                  Xem gần nhất: {formatDateTime(product.lastVideoPlayed)}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-x-4">
              <div className="flex items-center gap-x-1 text-pink-400" title="Lượt xem clip">
                <TikTokIcon className="size-4" />
                <span className="text-sm font-semibold">{product.videoPlayCount ?? 0}</span>
              </div>
              <div className="flex items-center gap-x-1 text-blue-400" title="Lượt xem sản phẩm">
                <MousePointer className="size-4" />
                <span className="text-sm font-medium">{product.clickCount}</span>
              </div>
              <div className="flex items-center gap-x-1 text-green-400" title="Thêm vào giỏ tư vấn">
                <ShoppingCart className="size-4" />
                <span className="text-sm font-medium">{product.addToCartCount}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="mt-6 pt-4 border-t border-gray-700">
          <Pagination
            data={{
              current_page: page,
              total_pages: totalPages,
              has_next: page < totalPages,
              has_prev: page > 1,
              per_page: ITEMS_PER_PAGE,
              total_items: totalPages * ITEMS_PER_PAGE,
            }}
            onPageChange={onPageChange}
          />
        </div>
      )}
    </Frame>
  );
}
