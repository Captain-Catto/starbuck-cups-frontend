"use client";

import { useState, useCallback } from "react";
import dynamic from "next/dynamic";
import { Plus, Download } from "lucide-react";
import Link from "next/link";
import { useOrderStats } from "@/hooks/admin/useOrderStats";
import { PageHeader } from "@/components/admin/PageHeader";
import { useRole } from "@/hooks/useRole";
import { PERMISSIONS } from "@/lib/permissions";

const OrderList = dynamic(
  () =>
    import("@/components/admin/orders/OrderList").then((mod) => ({
      default: mod.OrderList,
    })),
  { loading: () => <div className="h-96 bg-gray-800 rounded-lg animate-pulse" /> }
);

const OrderStatsCards = dynamic(
  () =>
    import("@/components/admin/orders/OrderStatsCards").then((mod) => ({
      default: mod.OrderStatsCards,
    })),
  {
    loading: () => (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {["a", "b", "c", "d"].map((id) => (
          <div
            key={id}
            className="h-28 bg-gray-800 rounded-lg border border-gray-700 animate-pulse"
          />
        ))}
      </div>
    ),
  }
);

const OrderFilters = dynamic(
  () =>
    import("@/components/admin/orders/OrderFilters").then((mod) => ({
      default: mod.OrderFilters,
    })),
  { loading: () => <div className="h-20 bg-gray-800 rounded-lg animate-pulse" /> }
);

export default function OrdersPage() {
  const { can } = useRole();
  const [filters, setFilters] = useState({
    searchTerm: "",
    statusFilter: "all",
    typeFilter: "all",
    dateFrom: "",
    dateTo: "",
    priceRange: "",
    freeShipping: "",
  });

  const {
    displayStats,
    loading: statsLoading,
    error: statsError,
    fetchStats,
  } = useOrderStats();

  const handleSearchChange = useCallback((value: string) => {
    setFilters((prev) => ({ ...prev, searchTerm: value }));
  }, []);

  const handleStatusChange = useCallback((value: string) => {
    setFilters((prev) => ({ ...prev, statusFilter: value }));
  }, []);

  const handleTypeChange = useCallback((value: string) => {
    setFilters((prev) => ({ ...prev, typeFilter: value }));
  }, []);

  const handleAdvancedFiltersChange = useCallback((advancedFilters: {
    dateFrom?: string;
    dateTo?: string;
    priceRange?: string;
    freeShipping?: string;
  }) => {
    setFilters((prev) => ({ ...prev, ...advancedFilters }));
  }, []);

  return (
    <div className="min-h-screen space-y-4 bg-gray-900 sm:space-y-6 sm:p-6">
      <PageHeader
        title="Quản lý đơn hàng"
        description="Theo dõi và xử lý đơn hàng từ khách hàng"
        action={
          <div className="flex gap-2 sm:gap-3">
            <button type="button" className="hidden items-center gap-2 rounded-lg bg-gray-700 px-4 py-2 text-white transition-colors hover:bg-gray-600 sm:inline-flex">
              <Download className="size-4" />
              Xuất Excel
            </button>
            {can(PERMISSIONS.ORDERS_MANAGE) && (
            <Link
              href="/admin/orders/new"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-gray-600 px-4 py-2 text-white transition-colors hover:bg-gray-700"
            >
              <Plus className="size-4" />
              Tạo đơn hàng
            </Link>
            )}
          </div>
        }
      />

      {/* Order Statistics */}
      <OrderStatsCards
        displayStats={displayStats}
        loading={statsLoading}
        error={statsError}
        onRetry={fetchStats}
      />

      {/* Filters */}
      <OrderFilters
        searchTerm={filters.searchTerm}
        onSearchChange={handleSearchChange}
        statusFilter={filters.statusFilter}
        onStatusChange={handleStatusChange}
        typeFilter={filters.typeFilter}
        onTypeChange={handleTypeChange}
        onAdvancedFiltersChange={handleAdvancedFiltersChange}
      />

      {/* Orders List */}
      <OrderList
        searchTerm={filters.searchTerm}
        statusFilter={filters.statusFilter}
        typeFilter={filters.typeFilter}
        dateFrom={filters.dateFrom}
        dateTo={filters.dateTo}
        priceRange={filters.priceRange}
        freeShipping={filters.freeShipping}
      />
    </div>
  );
}
