import { useState, useCallback, useEffect, useMemo } from "react";
import { useSelector } from "react-redux";
import type { RootState } from "@/store";
import { getAdminToken, getAdminAuthHeaders } from "@/lib/admin-token";

export interface OrderStats {
  total: number;
  pending: number;
  processing: number;
  shipped: number;
  delivered: number;
  cancelled: number;
  previousPeriod?: {
    total: number;
    pending: number;
    processing: number;
    shipped: number;
    delivered: number;
    cancelled: number;
  };
}

export interface UseOrderStatsReturn {
  stats: OrderStats | null;
  loading: boolean;
  error: string | null;
  fetchStats: () => Promise<void>;
  clearError: () => void;
  displayStats: Array<{
    label: string;
    value: string;
    change: string;
    trend: "up" | "down";
  }>;
}

type OrderStatsCache = {
  token: string | null;
  value: OrderStats | null;
  fetchedAt: number;
  inFlight: Promise<OrderStats> | null;
};

const ORDER_STATS_CACHE_TTL_MS = 30_000;
// Keyed by a constant, not the access token, which changes on every silent refresh
const CACHE_KEY = "session";

const orderStatsCache: OrderStatsCache = {
  token: null,
  value: null,
  fetchedAt: 0,
  inFlight: null,
};

export function invalidateOrderStatsCache() {
  orderStatsCache.token = null;
  orderStatsCache.value = null;
  orderStatsCache.fetchedAt = 0;
  orderStatsCache.inFlight = null;
}

function isOrderStatsCacheFresh() {
  return (
    orderStatsCache.token === CACHE_KEY &&
    orderStatsCache.value !== null &&
    Date.now() - orderStatsCache.fetchedAt < ORDER_STATS_CACHE_TTL_MS
  );
}

export function useOrderStats(): UseOrderStatsReturn {
  const [stats, setStats] = useState<OrderStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Only flips on login/logout; the token itself changes on every silent refresh
  const hasToken = useSelector((state: RootState) => Boolean(state.auth.token));

  // Fetch order statistics
  const fetchStats = useCallback(
    async (forceRefresh = false) => {
      if (!getAdminToken()) {
        setLoading(false);
        return;
      }

      const hasCachedStats =
        orderStatsCache.token === CACHE_KEY && orderStatsCache.value !== null;
      if (hasCachedStats) {
        setStats(orderStatsCache.value);
      }

      if (!forceRefresh && isOrderStatsCacheFresh()) {
        setError(null);
        setLoading(false);
        return;
      }

      setLoading(forceRefresh || !hasCachedStats);
      setError(null);

      try {
        if (!orderStatsCache.inFlight || forceRefresh) {
          const authHeaders = getAdminAuthHeaders();

          orderStatsCache.inFlight = fetch("/api/admin/orders/stats", {
            headers: authHeaders,
          })
            .then(async (response) => {
              const data = await response.json();

              if (data.success) {
                orderStatsCache.token = CACHE_KEY;
                orderStatsCache.value = data.data;
                orderStatsCache.fetchedAt = Date.now();
                return data.data as OrderStats;
              }

              throw new Error(data.message || "Không thể tải thống kê đơn hàng");
            })
            .finally(() => {
              orderStatsCache.inFlight = null;
            });
        }

        const freshStats = await orderStatsCache.inFlight;
        setStats(freshStats);
      } catch {
        if (!hasCachedStats || forceRefresh) {
          setError("Lỗi kết nối. Vui lòng thử lại.");
        }
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Clear error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Auto fetch stats on mount and when token changes
  useEffect(() => {
    if (hasToken) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount: the load callback sets its loading state when the request starts
      fetchStats(false);
    }
  }, [hasToken, fetchStats]);

  // Calculate percentage change
  const calculateChange = useCallback(
    (
      current: number,
      previous: number
    ): { change: string; trend: "up" | "down" } => {
      if (previous === 0) {
        return {
          change: current > 0 ? "+100%" : "0%",
          trend: current > 0 ? "up" : "down",
        };
      }

      const percentage = ((current - previous) / previous) * 100;
      const trend = percentage >= 0 ? "up" : "down";
      const change =
        percentage >= 0
          ? `+${percentage.toFixed(1)}%`
          : `${percentage.toFixed(1)}%`;

      return { change, trend };
    },
    []
  );

  // Prepare stats for display
  const displayStats = useMemo(() => stats
    ? [
        {
          label: "Tổng đơn hàng",
          value: (stats.total || 0).toString(),
          ...calculateChange(stats.total || 0, stats.previousPeriod?.total || 0),
        },
        {
          label: "Chờ xử lý",
          value: (stats.pending || 0).toString(),
          ...calculateChange(
            stats.pending || 0,
            stats.previousPeriod?.pending || 0
          ),
        },
        {
          label: "Đang giao",
          value: ((stats.shipped || 0) + (stats.processing || 0)).toString(),
          ...calculateChange(
            (stats.shipped || 0) + (stats.processing || 0),
            (stats.previousPeriod?.shipped || 0) +
              (stats.previousPeriod?.processing || 0)
          ),
        },
        {
          label: "Hoàn thành",
          value: (stats.delivered || 0).toString(),
          ...calculateChange(
            stats.delivered || 0,
            stats.previousPeriod?.delivered || 0
          ),
        },
      ]
    : [
        {
          label: "Tổng đơn hàng",
          value: "0",
          change: "0%",
          trend: "up" as const,
        },
        {
          label: "Chờ xử lý",
          value: "0",
          change: "0%",
          trend: "up" as const,
        },
        {
          label: "Đang giao",
          value: "0",
          change: "0%",
          trend: "up" as const,
        },
        {
          label: "Hoàn thành",
          value: "0",
          change: "0%",
          trend: "up" as const,
        },
      ], [stats, calculateChange]);

  return {
    stats,
    loading,
    error,
    fetchStats: () => fetchStats(true),
    clearError,
    displayStats,
  };
}
