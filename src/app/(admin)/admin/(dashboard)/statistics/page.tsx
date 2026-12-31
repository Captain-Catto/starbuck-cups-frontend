"use client";

import { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { DatePicker } from "@/components/admin/DatePicker";
import { PageHeader } from "@/components/admin/PageHeader";
import StatisticsLoading from "./loading";
import { ErrorMessage } from "@/components/admin/ErrorMessage";
import { statisticsQuery, useStatistics } from "@/hooks/useStatistics";
import {
  useTopClickedProducts,
  useTopConversionProducts,
  useTopVideoProducts,
} from "@/hooks/admin/useProductAnalytics";

const OverviewCards = dynamic(
  () =>
    import("@/components/admin/statistics/OverviewCards").then((mod) => ({
      default: mod.OverviewCards,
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

const RevenueTrend = dynamic(
  () =>
    import("@/components/admin/statistics/RevenueTrend").then((mod) => ({
      default: mod.RevenueTrend,
    })),
  { loading: () => <div className="h-64 bg-gray-800 rounded-lg animate-pulse" /> }
);

// Lazy-load below-fold components for faster initial render
const TopSellingProducts = dynamic(
  () =>
    import("@/components/admin/statistics/TopSellingProducts").then((mod) => ({
      default: mod.TopSellingProducts,
    })),
  { loading: () => <div className="bg-gray-800 rounded-lg h-64 animate-pulse border border-gray-700" /> }
);
const TopCustomersList = dynamic(
  () =>
    import("@/components/admin/statistics/TopCustomersList").then((mod) => ({
      default: mod.TopCustomersList,
    })),
  { loading: () => <div className="bg-gray-800 rounded-lg h-64 animate-pulse border border-gray-700" /> }
);
const OrderValueTable = dynamic(
  () =>
    import("@/components/admin/statistics/OrderValueTable").then((mod) => ({
      default: mod.OrderValueTable,
    })),
  { loading: () => <div className="bg-gray-800 rounded-lg h-64 animate-pulse border border-gray-700" /> }
);
const LowStockAlert = dynamic(
  () =>
    import("@/components/admin/statistics/LowStockAlert").then((mod) => ({
      default: mod.LowStockAlert,
    })),
  { loading: () => <div className="bg-gray-800 rounded-lg h-40 animate-pulse border border-gray-700" /> }
);
const AnalyticsOverview = dynamic(
  () =>
    import("@/components/admin/analytics/AnalyticsOverview").then((mod) => ({
      default: mod.AnalyticsOverview,
    })),
  { loading: () => <div className="bg-gray-800 rounded-lg h-48 animate-pulse border border-gray-700" /> }
);
const TopClickedProducts = dynamic(
  () =>
    import("@/components/admin/analytics/TopClickedProducts").then((mod) => ({
      default: mod.TopClickedProducts,
    })),
  { loading: () => <div className="bg-gray-800 rounded-lg h-64 animate-pulse border border-gray-700" /> }
);
const TopVideoProducts = dynamic(
  () =>
    import("@/components/admin/analytics/TopVideoProducts").then((mod) => ({
      default: mod.TopVideoProducts,
    })),
  { loading: () => <div className="bg-gray-800 rounded-lg h-64 animate-pulse border border-gray-700" /> }
);
const TopConversionProducts = dynamic(
  () =>
    import("@/components/admin/analytics/TopConversionProducts").then((mod) => ({
      default: mod.TopConversionProducts,
    })),
  { loading: () => <div className="bg-gray-800 rounded-lg h-64 animate-pulse border border-gray-700" /> }
);

/** Today in Vietnam as "YYYY-MM-DD" */
const vnToday = () => new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);

const FIRST_DAY = "2024-01-01";

const PERIODS = [
  { value: "day", label: "Ngày" },
  { value: "week", label: "Tuần" },
  { value: "month", label: "Tháng" },
  { value: "year", label: "Năm" },
] as const;

const periodButtonClass = (active: boolean) =>
  `px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
    active ? "bg-gray-700 text-white" : "bg-gray-800 text-gray-400 hover:text-gray-300"
  }`;

const dateInputClass = (active: boolean) =>
  `h-9 rounded-lg border px-3 text-sm font-medium disabled:opacity-50 ${
    active ? "border-gray-500 bg-gray-700 text-white" : "border-gray-700 bg-gray-800 text-gray-400"
  }`;

export default function StatisticsPage() {
  const [period, setPeriod] = useState<"day" | "week" | "month" | "year">("month");
  // A chosen day ("YYYY-MM-DD") takes over from the period; "" when none
  const [date, setDate] = useState("");
  // The last day of a chosen range that starts at `date`; "" for that one day only
  const [dateTo, setDateTo] = useState("");
  const [clickedProductsPage, setClickedProductsPage] = useState(1);
  const [conversionProductsPage, setConversionProductsPage] = useState(1);
  const [videoProductsPage, setVideoProductsPage] = useState(1);
  const [enableAnalyticsFetch, setEnableAnalyticsFetch] = useState(false);
  const analyticsSectionRef = useRef<HTMLDivElement | null>(null);
  const { data, loading, error, fetchStatistics } = useStatistics(period, date, dateTo);

  useEffect(() => {
    if (!data?.productAnalytics || enableAnalyticsFetch) {
      return;
    }

    const target = analyticsSectionRef.current;
    if (!target) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setEnableAnalyticsFetch(true);
          }
        });
      },
      {
        root: null,
        rootMargin: "300px 0px",
        threshold: 0.05,
      }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [data?.productAnalytics, enableAnalyticsFetch]);

  // Fetch paginated analytics data only when analytics section is near viewport
  const { products: clickedProducts, totalPages: clickedTotalPages, loading: clickedLoading } =
    useTopClickedProducts(10, clickedProductsPage, enableAnalyticsFetch);

  const { products: conversionProducts, totalPages: conversionTotalPages, loading: conversionLoading } =
    useTopConversionProducts(10, conversionProductsPage, enableAnalyticsFetch);

  const { products: videoProducts, totalPages: videoTotalPages, loading: videoLoading } =
    useTopVideoProducts(10, videoProductsPage, enableAnalyticsFetch);

  const handlePeriodChange = (newPeriod: "day" | "week" | "month" | "year") => {
    setPeriod(newPeriod);
    setDate("");
    setDateTo("");
  };

  const handleDateChange = (value: string) => {
    setDate(value);
    // A range cannot end before it starts
    if (!value || value > dateTo) setDateTo("");
  };

  const handleClickedProductsPageChange = (page: number) => {
    setClickedProductsPage(page);
  };

  const handleConversionProductsPageChange = (page: number) => {
    setConversionProductsPage(page);
  };

  // Stays on screen while numbers load or fail, so another day or period can still be picked
  const header = (
    <>
      <PageHeader
        title="Thống kê"
        description="Báo cáo chi tiết về doanh số, khách hàng và sản phẩm"
      />

      {/* Period Selector */}
      <div className="flex flex-wrap items-center gap-2">
        {PERIODS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            onClick={() => handlePeriodChange(value)}
            aria-pressed={!date && period === value}
            className={periodButtonClass(!date && period === value)}
          >
            {label}
          </button>
        ))}
        <div className="flex items-center gap-2 text-sm text-gray-400">
          Từ
          <DatePicker
            label="Từ ngày"
            title="Chọn một ngày để xem ngày đó"
            value={date}
            min={FIRST_DAY}
            max={vnToday()}
            onChange={handleDateChange}
            className={dateInputClass(Boolean(date))}
          />
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-400">
          đến
          <DatePicker
            label="Đến ngày"
            title={date ? "Để trống thì chỉ xem một ngày" : "Chọn từ ngày trước"}
            value={dateTo}
            min={date || FIRST_DAY}
            max={vnToday()}
            openAt={date}
            disabled={!date}
            onChange={setDateTo}
            className={dateInputClass(Boolean(dateTo))}
          />
        </div>
      </div>
    </>
  );

  if (loading) {
    return (
      <div className="space-y-6">
        {header}
        <StatisticsLoading />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="space-y-6">
        {header}
        <ErrorMessage error={error || "Không có dữ liệu thống kê"} onRetry={() => fetchStatistics(period)} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {header}

      {/* Overview Cards */}
      <OverviewCards
        data={data.overview}
        period={period}
        date={date}
        dateTo={dateTo}
        lowStockCount={data.lowStockProducts?.length || 0}
      />

      {/* Revenue Trend */}
      <RevenueTrend data={data.revenueTrend} unit={data.trendUnit ?? (!date && period === "year" ? "month" : "day")} />

      {/* Top Selling Products & Top Customers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TopSellingProducts products={data.topSellingProducts} />
        <TopCustomersList customers={data.topCustomers} />
      </div>

      {/* Order values customers usually buy at */}
      {data.orderValues && <OrderValueTable data={data.orderValues} timeQuery={statisticsQuery(period, date, dateTo)} />}

      {/* Low Stock Products Alert */}
      <LowStockAlert />

      {/* Product Analytics Section */}
      {data.productAnalytics && (
        <div ref={analyticsSectionRef}>
          {enableAnalyticsFetch ? (
            <>
              {/* Analytics Overview */}
              <AnalyticsOverview
                data={{
                  totalClicks: data.productAnalytics.summary.totalClicks,
                  totalAddToCarts: data.productAnalytics.summary.totalAddToCarts,
                  overallConversionRate:
                    data.productAnalytics.summary.overallConversionRate,
                  uniqueProductsClicked:
                    data.productAnalytics.topClickedProducts.length,
                  uniqueProductsAddedToCart:
                    data.productAnalytics.topAddToCartProducts.length,
                  topClickedProducts: data.productAnalytics.topClickedProducts,
                  topConversionProducts:
                    data.productAnalytics.topConversionProducts,
                }}
              />

              {/* Top Clicked Products & Top Conversion Products */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <TopClickedProducts
                  page={clickedProductsPage}
                  totalPages={clickedTotalPages}
                  onPageChange={handleClickedProductsPageChange}
                  products={clickedProducts}
                  loading={clickedLoading}
                />
                <TopConversionProducts
                  page={conversionProductsPage}
                  totalPages={conversionTotalPages}
                  onPageChange={handleConversionProductsPageChange}
                  products={conversionProducts}
                  loading={conversionLoading}
                />
              </div>

              {/* Which products' TikTok videos visitors played */}
              <div className="mt-6">
                <TopVideoProducts
                  page={videoProductsPage}
                  totalPages={videoTotalPages}
                  onPageChange={setVideoProductsPage}
                  products={videoProducts}
                  loading={videoLoading}
                />
              </div>
            </>
          ) : (
            <div className="bg-gray-800 rounded-xl border border-gray-700 p-6 text-gray-300">
              Đang chuẩn bị dữ liệu analytics…
            </div>
          )}
        </div>
      )}
    </div>
  );
}
