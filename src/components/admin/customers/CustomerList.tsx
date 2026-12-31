"use client";

import { messengerUrl } from "@/lib/contactLinks";
import { formatK } from "@/lib/revenueFormula";

import { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, Edit, MessageCircle, Trash2 } from "lucide-react";

import { useAdminCustomers } from "@/hooks/admin/useCustomers";
import { CustomerConfirmModal } from "./CustomerConfirmModal";
import { timeAgo } from "@/lib/utils/dateUtils";
import { useRole } from "@/hooks/useRole";
import { PERMISSIONS } from "@/lib/permissions";
import { customerTier, giftValue, formatPoints, TIER_LEVELS, type TierThresholds, vnDaysSince, daysAgoLabel, INACTIVE_DAYS } from "@/lib/customerTier";

const formatDate = (dateString: string) =>
  new Date(dateString).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });


interface CustomerListProps {
  searchTerm: string;
  vipStatus?: string;
  dateFrom?: string;
  dateTo?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  /** Year the numbers cover ("2026"), or "all" */
  year: string;
  thresholds: TierThresholds;
}

export function CustomerList({
  searchTerm,
  vipStatus = "all",
  dateFrom = "",
  dateTo = "",
  sortBy = "createdAt",
  sortOrder = "desc",
  year,
  thresholds,
}: CustomerListProps) {
  const router = useRouter();
  const { can } = useRole();
  const canManage = can(PERMISSIONS.CUSTOMERS_MANAGE);
  const {
    customers,
    loading,
    actionLoading,
    confirmModal,
    handleDelete,
    performDelete,
    setConfirmModal,
  } = useAdminCustomers(searchTerm, vipStatus, dateFrom, dateTo, year);

  // Sort API results client-side since backend always returns createdAt DESC
  const sortedCustomers = useMemo(() => {
    if (!customers.length) return customers;
    return customers.toSorted((a, b) => {
      let aValue: string | number | Date;
      let bValue: string | number | Date;

      switch (sortBy) {
        case "fullName":
          aValue = a.fullName || "";
          bValue = b.fullName || "";
          break;
        case "totalSpent":
          aValue = a.totalSpent || 0;
          bValue = b.totalSpent || 0;
          break;
        case "contributionPoints":
          aValue = Number(a.contributionPoints) || 0;
          bValue = Number(b.contributionPoints) || 0;
          break;
        case "orderCount":
          aValue = a._count?.orders || 0;
          bValue = b._count?.orders || 0;
          break;
        case "createdAt":
        default:
          aValue = new Date(a.createdAt);
          bValue = new Date(b.createdAt);
          break;
      }

      if (typeof aValue === "string") {
        return sortOrder === "asc"
          ? aValue.localeCompare(bValue as string)
          : (bValue as string).localeCompare(aValue);
      }

      const diff = (aValue as number) > (bValue as number) ? 1 : (aValue as number) < (bValue as number) ? -1 : 0;
      return sortOrder === "asc" ? diff : -diff;
    });
  }, [customers, sortBy, sortOrder]);



  if (loading) {
    return (
      <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <div className="animate-pulse min-w-[800px]">
            <div className="bg-gray-700 px-6 py-3 flex gap-4">
              <div className="h-4 bg-gray-600 rounded w-40"></div>
              <div className="h-4 bg-gray-600 rounded w-24"></div>
              <div className="h-4 bg-gray-600 rounded w-24"></div>
              <div className="h-4 bg-gray-600 rounded w-24"></div>
              <div className="h-4 bg-gray-600 rounded w-28"></div>
              <div className="h-4 bg-gray-600 rounded w-24"></div>
              <div className="h-4 bg-gray-600 rounded w-16 ml-auto"></div>
            </div>
            <div className="divide-y divide-gray-700">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="px-6 py-4 flex gap-4 items-center">
                  <div className="space-y-2 w-40 shrink-0">
                    <div className="h-4 bg-gray-700 rounded w-36"></div>
                    <div className="h-3 bg-gray-700 rounded w-20"></div>
                  </div>
                  <div className="h-4 bg-gray-700 rounded w-24 shrink-0"></div>
                  <div className="h-4 bg-gray-700 rounded w-24 shrink-0"></div>
                  <div className="space-y-2 w-24 shrink-0">
                    <div className="h-4 bg-gray-700 rounded w-20"></div>
                    <div className="h-3 bg-gray-700 rounded w-16"></div>
                  </div>
                  <div className="space-y-2 w-28 shrink-0">
                    <div className="h-4 bg-gray-700 rounded w-24"></div>
                    <div className="h-3 bg-gray-700 rounded w-16"></div>
                  </div>
                  <div className="space-y-2 w-24 shrink-0">
                    <div className="h-4 bg-gray-700 rounded w-20"></div>
                    <div className="h-3 bg-gray-700 rounded w-16"></div>
                  </div>
                  <div className="flex justify-end gap-2 ml-auto">
                    <div className="size-8 bg-gray-700 rounded"></div>
                    <div className="size-8 bg-gray-700 rounded"></div>
                    <div className="size-8 bg-gray-700 rounded"></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
      {/* Phone: one card per customer instead of the 11-column table */}
      <ul className="divide-y divide-gray-700 md:hidden">
        {sortedCustomers.map((customer, index) => {
          const days = customer.lastOrderDate ? vnDaysSince(customer.lastOrderDate) ?? 0 : null;
          const quiet = days !== null && days >= INACTIVE_DAYS;
          const tier = customerTier(customer.totalSpent, thresholds);
          const phone = customer.customerPhones?.[0]?.phoneNumber;
          return (
            <li key={customer.id} className={quiet ? "border-l-2 border-red-500 bg-red-950/40" : ""}>
              <Link href={`/admin/customers/${customer.id}`} className="block px-4 py-3 active:bg-gray-700">
                <div className="flex items-center gap-2">
                  <span className="w-6 shrink-0 text-right text-xs tabular-nums text-gray-500">{index + 1}</span>
                  <span className="min-w-0 flex-1 truncate font-medium text-white">{customer.fullName || "Chưa có tên"}</span>
                  <span className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-semibold ${tier.className}`}>{tier.label}</span>
                </div>
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 pl-8 text-xs text-gray-400">
                  {phone && <span className="text-gray-200">{phone}</span>}
                  <span>
                    Doanh số <b className="font-semibold text-white">{formatK(customer.totalSpent || 0)}</b> · {customer._count?.orders || 0} đơn
                  </span>
                  <span>Quà {formatK(giftValue(customer, thresholds))}</span>
                </div>
                <div className={`mt-0.5 pl-8 text-xs ${quiet ? "font-semibold text-red-400" : "text-gray-400"}`}>
                  {days === null ? "Chưa có đơn" : `Đơn cuối: ${daysAgoLabel(days)}`}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="hidden overflow-x-auto md:block">
        <table className="min-w-full divide-y divide-gray-700">
          <thead className="bg-gray-700">
            <tr>
              <th className="py-3 pl-4 pr-2 text-right text-xs font-medium text-white uppercase tracking-wider">
                STT
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                Thông tin khách hàng
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                Liên hệ
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                Đã tạo
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                Doanh số
              </th>
              <th
                className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider"
                title="Tổng số sản phẩm trong các đơn đã giao"
              >
                Số lượng SP
              </th>
              <th
                className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider"
                title="Cộng điểm của từng sản phẩm trong các đơn đã giao (1 điểm hàng bán thường, 0.5/0.2 hàng sale)"
              >
                Độ CH
              </th>
              <th
                className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider"
                title="Doanh số × (1,9% VIP1–VIP2, 2,3% từ VIP3) × độ CH ÷ số lượng SP"
              >
                Trị giá quà
              </th>
              <th
                className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider"
                title={`Theo doanh số: ${TIER_LEVELS.toReversed()
                  .map((l) => `${l.tier.label} từ ${formatK(thresholds[l.key])}`)
                  .join(", ")}`}
              >
                Cấp bậc
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                Đơn hàng cuối
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-white uppercase tracking-wider">
                Hành động
              </th>
            </tr>
          </thead>
          <tbody className="bg-gray-800 divide-y divide-gray-700">
            {sortedCustomers.map((customer, index) => (
              <tr
                key={customer.id}
                role="button"
                tabIndex={0}
                className={`cursor-pointer ${
                  (vnDaysSince(customer.lastOrderDate) ?? 0) >= INACTIVE_DAYS
                    ? "bg-red-950/40 hover:bg-red-900/40 border-l-2 border-red-500"
                    : "hover:bg-gray-700"
                }`}
                onClick={() => router.push(`/admin/customers/${customer.id}`)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && router.push(`/admin/customers/${customer.id}`)}
              >
                {/* Position in the list as currently sorted and filtered */}
                <td className="py-4 pl-4 pr-2 text-right text-sm tabular-nums text-gray-400">{index + 1}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="max-w-48">
                    <div className="flex items-center gap-2">
                      <div
                        className="text-sm font-medium text-white truncate"
                        title={customer.fullName || "Chưa có tên"}
                      >
                        {customer.fullName || "Chưa có tên"}
                      </div>
                      {customer.isVip && (
                        <span className="inline-flex items-center px-2 py-1 text-xs font-semibold rounded-full bg-yellow-900/30 text-yellow-300 border border-yellow-700">
                          VIP
                        </span>
                      )}
                    </div>
                    {customer.notes && (
                      <div
                        className="text-sm text-gray-300 truncate"
                        title={customer.notes}
                      >
                        {customer.notes}
                      </div>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="space-y-1">
                    {customer.customerPhones && customer.customerPhones.length > 0 && (
                      <div className="flex items-center gap-2 text-sm text-white">
                        {customer.customerPhones[0].phoneNumber}
                      </div>
                    )}
                    {messengerUrl(customer.messengerId) && (
                      <a
                        href={messengerUrl(customer.messengerId)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 text-sm text-sky-400 hover:underline"
                        title="Mở link Messenger của khách"
                      >
                        <MessageCircle className="size-3.5" />
                        Messenger
                      </a>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-white">{timeAgo(customer.createdAt)}</div>
                  <div className="text-sm text-gray-400">{formatDate(customer.createdAt)}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-white">
                    {formatK(customer.totalSpent || 0)}
                  </div>
                  <div className="text-sm text-gray-300">
                    {customer._count?.orders || 0} đơn
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-white">{customer.productCount ?? 0}</div>
                  <div className="text-sm text-gray-300">sản phẩm</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-white">{formatPoints(customer.contributionPoints)}</div>
                  <div className="text-sm text-gray-300">điểm</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-white">{formatK(giftValue(customer, thresholds))}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {(() => {
                    const tier = customerTier(customer.totalSpent, thresholds);
                    return (
                      <span
                        className={`inline-flex items-center px-2.5 py-1 text-xs font-semibold rounded-full border ${tier.className}`}
                        title={tier.title}
                      >
                        {tier.label}
                      </span>
                    );
                  })()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {customer.lastOrderDate ? (
                    // Orders recorded by day are stored at noon, so show the day only, not a clock time
                    (() => {
                      const days = vnDaysSince(customer.lastOrderDate) ?? 0;
                      const quiet = days >= INACTIVE_DAYS;
                      return (
                        <div title={quiet ? `Đã ${days} ngày chưa mua` : undefined}>
                          <div className={`text-sm ${quiet ? "font-semibold text-red-400" : "text-white"}`}>{daysAgoLabel(days)}</div>
                          <div className={`text-sm ${quiet ? "text-red-400/80" : "text-gray-400"}`}>
                            {new Date(customer.lastOrderDate).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" })}
                          </div>
                        </div>
                      );
                    })()
                  ) : (
                    <div className="text-sm text-gray-400">Chưa có đơn</div>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <div className="flex items-center justify-end gap-2">
                    <Link
                      href={`/admin/customers/${customer.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="text-white hover:bg-gray-700 p-1 rounded transition-colors cursor-pointer"
                      title="Xem chi tiết"
                      aria-label="Xem chi tiết khách hàng"
                    >
                      <Eye className="size-4" />
                    </Link>
                    <Link
                      href={`/admin/customers/${customer.id}?edit=true`}
                      onClick={(e) => e.stopPropagation()}
                      className={`text-white hover:bg-gray-700 p-1 rounded transition-colors cursor-pointer ${canManage ? "" : "hidden"}`}
                      title="Chỉnh sửa"
                      aria-label="Chỉnh sửa khách hàng"
                    >
                      <Edit className="size-4" />
                    </Link>
                    <button type="button"
                      onClick={(e) => { e.stopPropagation(); handleDelete(customer); }}
                      disabled={actionLoading === `delete-${customer.id}`}
                      className={`text-white hover:bg-gray-700 p-1 rounded transition-colors cursor-pointer ${canManage ? "" : "hidden"}`}
                      title="Xóa"
                      aria-label="Xóa khách hàng"
                    >
                      {actionLoading === `delete-${customer.id}` ? (
                        <div className="animate-spin rounded-full size-4 border-b-2 border-current"></div>
                      ) : (
                        <Trash2 className="size-4" />
                      )}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {sortedCustomers.length === 0 && (
        <div className="px-6 py-12 text-center">
          <div className="text-gray-300">
            {searchTerm ? "Không tìm thấy khách hàng nào" : "Chưa có khách hàng nào"}
          </div>
        </div>
      )}

      <CustomerConfirmModal
        confirmModal={confirmModal}
        onCancel={() => setConfirmModal({ show: false, customer: null, action: "delete" })}
        onConfirm={() => {
          if (confirmModal.customer) {
            performDelete(confirmModal.customer);
            setConfirmModal({ show: false, customer: null, action: "delete" });
          }
        }}
      />
    </div>
  );
}
