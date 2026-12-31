import { invalidateDashboardCache } from "@/hooks/admin/useDashboard";
import { invalidateStatisticsCache } from "@/hooks/useStatistics";

export function invalidateProductDependentCaches() {
  invalidateDashboardCache();
  invalidateStatisticsCache();
}

export function invalidateOrderDependentCaches() {
  invalidateDashboardCache();
  invalidateStatisticsCache();
}
