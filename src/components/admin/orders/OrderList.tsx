"use client";

import { formatK } from "@/lib/revenueFormula";
import { memo, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Eye,
  Package,
  User,
  Calendar,
  MapPin,
  CircleDollarSign,
  AlertCircle,
} from "lucide-react";
import { useOrders } from "@/hooks/admin/useOrders";
import { Pagination } from "@/components/ui/Pagination";

interface OrderListProps {
  searchTerm: string;
  statusFilter: string;
  typeFilter: string;
  dateFrom?: string;
  dateTo?: string;
  priceRange?: string;
  freeShipping?: string;
}

const statusConfig: Record<string, { label: string; color: string }> = {
  pending: { label: "Chờ xử lý", color: "bg-gray-700 text-white" },
  confirmed: { label: "Đã xác nhận", color: "bg-gray-600 text-white" },
  processing: { label: "Đang xử lý", color: "bg-gray-700 text-white" },
  shipped: { label: "Đang giao", color: "bg-gray-600 text-white" },
  delivered: { label: "Đã giao", color: "bg-gray-700 text-white" },
  cancelled: { label: "Đã hủy", color: "bg-gray-800 text-white" },
};

// Purchases entered from a customer's page (MUA…) only have a day, stored as noon: show no clock time for them
const formatDate = (dateString: string, orderNumber?: string) =>
  new Date(dateString).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    ...(orderNumber?.startsWith("MUA") ? {} : { hour: "2-digit", minute: "2-digit" }),
  });

const LoadingSkeleton = memo(function LoadingSkeleton() {
  return (
    <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
      <div className="animate-pulse">
        <div className="bg-gray-700 px-6 py-3">
          <div className="grid grid-cols-6 gap-4">
            <div className="h-4 bg-gray-600 rounded w-20"></div>
            <div className="h-4 bg-gray-600 rounded w-24"></div>
            <div className="h-4 bg-gray-600 rounded w-28"></div>
            <div className="h-4 bg-gray-600 rounded w-20"></div>
            <div className="h-4 bg-gray-600 rounded w-20"></div>
            <div className="h-4 bg-gray-600 rounded w-16"></div>
          </div>
        </div>
        <div className="divide-y divide-gray-700">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="px-6 py-4 bg-gray-800">
              <div className="grid grid-cols-6 gap-4 items-center">
                <div className="space-y-2">
                  <div className="h-4 bg-gray-700 rounded w-24"></div>
                  <div className="h-5 bg-gray-700 rounded w-20"></div>
                </div>
                <div className="space-y-2">
                  <div className="h-4 bg-gray-700 rounded w-32"></div>
                  <div className="h-3 bg-gray-700 rounded w-24"></div>
                </div>
                <div className="space-y-2">
                  <div className="h-4 bg-gray-700 rounded w-28"></div>
                  <div className="h-3 bg-gray-700 rounded w-36"></div>
                </div>
                <div className="space-y-2">
                  <div className="h-4 bg-gray-700 rounded w-20"></div>
                  <div className="h-3 bg-gray-700 rounded w-16"></div>
                </div>
                <div>
                  <div className="h-4 bg-gray-700 rounded w-24"></div>
                </div>
                <div className="text-right">
                  <div className="h-8 bg-gray-700 rounded w-16 ml-auto"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});

interface OrderRowProps {
  order: {
    id: string;
    orderNumber: string;
    status: string;
    orderType: "PRODUCT" | "CUSTOM";
    totalAmount: string;
    createdAt: string;
    deliveryAddress?: {
      city?: string;
      district?: string;
      addressLine?: string;
    };
    customer: {
      fullName?: string;
      customerPhones?: Array<{
        id: string;
        phoneNumber: string;
        isMain: boolean;
      }>;
    };
    _count?: {
      items: number;
    };
  };
}

const OrderRow = memo(
  function OrderRow({ order }: OrderRowProps) {
    const router = useRouter();
    return (
      <tr
        role="button"
        tabIndex={0}
        className="hover:bg-gray-700 cursor-pointer"
        onClick={() => router.push(`/admin/orders/${order.id}`)}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && router.push(`/admin/orders/${order.id}`)}
      >
        <td className="px-6 py-4 whitespace-nowrap">
          <div>
            <div className="text-sm font-medium text-white">{order.orderNumber}</div>
            <div className="flex items-center mt-1">
              <span
                className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                  statusConfig[order.status.toLowerCase()]?.color ||
                  "bg-gray-700 text-white"
                }`}
              >
                {statusConfig[order.status.toLowerCase()]?.label || order.status}
              </span>
            </div>
          </div>
        </td>
        <td className="px-6 py-4 whitespace-nowrap">
          <div>
            <div className="text-sm font-medium text-white">
              {order.customer.fullName || "Khách hàng"}
            </div>
            <div className="text-xs text-gray-300">
              {order.customer.customerPhones?.find((phone) => phone.isMain)
                ?.phoneNumber ||
                order.customer.customerPhones?.[0]?.phoneNumber ||
                "Chưa có số điện thoại"}
            </div>
          </div>
        </td>
        <td className="px-6 py-4">
          <div>
            <div className="text-sm text-white">
              {order.deliveryAddress?.city || "Chưa có địa chỉ"}
            </div>
            <div className="text-xs text-gray-300 max-w-xs">
              {order.deliveryAddress?.district && order.deliveryAddress?.addressLine
                ? `${order.deliveryAddress.district}, ${order.deliveryAddress.addressLine}`
                : order.deliveryAddress?.district ||
                  order.deliveryAddress?.addressLine ||
                  ""}
            </div>
          </div>
        </td>
        <td className="px-6 py-4 whitespace-nowrap">
          <div>
            <div className="text-sm font-medium text-white">
              {formatK(order.totalAmount)}
            </div>
            <div className="text-xs text-gray-300">
              {order.orderType === "PRODUCT"
                ? `${order._count?.items || 0} sản phẩm`
                : "Đơn tùy chỉnh"}
            </div>
          </div>
        </td>
        <td className="px-6 py-4 whitespace-nowrap">
          <div className="text-sm text-white">{formatDate(order.createdAt, order.orderNumber)}</div>
        </td>
        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
          <Link
            href={`/admin/orders/${order.id}`}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 px-3 py-2 text-sm text-white hover:bg-gray-700 rounded-lg transition-colors cursor-pointer"
          >
            <Eye className="size-4" />
            Chi tiết
          </Link>
        </td>
      </tr>
    );
  },
  (prev, next) => prev.order === next.order
);

const OrderCard = memo(
  function OrderCard({ order }: OrderRowProps) {
    const phone =
      order.customer.customerPhones?.find((p) => p.isMain)?.phoneNumber ||
      order.customer.customerPhones?.[0]?.phoneNumber ||
      "Chưa có số điện thoại";
    const address = [
      order.deliveryAddress?.addressLine,
      order.deliveryAddress?.district,
      order.deliveryAddress?.city,
    ]
      .filter(Boolean)
      .join(", ");

    return (
      <li>
        <Link
          href={`/admin/orders/${order.id}`}
          className="block p-3 active:bg-gray-700"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-white">
                {order.orderNumber}
              </div>
              <div className="mt-0.5 text-xs text-gray-300">
                {formatDate(order.createdAt, order.orderNumber)}
              </div>
            </div>
            <div className="shrink-0 text-right">
              <div className="text-sm font-semibold text-white">
                {formatK(order.totalAmount)}
              </div>
              <div className="mt-0.5 text-xs text-gray-300">
                {order.orderType === "PRODUCT"
                  ? `${order._count?.items || 0} sản phẩm`
                  : "Đơn tùy chỉnh"}
              </div>
            </div>
          </div>

          <div className="mt-2 flex items-center justify-between gap-3">
            <div className="min-w-0 text-sm text-white">
              <span className="font-medium">
                {order.customer.fullName || "Khách hàng"}
              </span>
              <span className="text-gray-300"> · {phone}</span>
            </div>
            <span
              className={`inline-flex shrink-0 rounded-full px-2 py-1 text-xs font-semibold ${
                statusConfig[order.status.toLowerCase()]?.color ||
                "bg-gray-700 text-white"
              }`}
            >
              {statusConfig[order.status.toLowerCase()]?.label || order.status}
            </span>
          </div>

          {address && (
            <div className="mt-1.5 flex items-start gap-1.5 text-xs text-gray-300">
              <MapPin className="mt-0.5 size-3.5 shrink-0" />
              <span className="line-clamp-2">{address}</span>
            </div>
          )}
        </Link>
      </li>
    );
  },
  (prev, next) => prev.order === next.order
);

export function OrderList(props: OrderListProps) {
  const { orders, pagination, loading, error, setPage } = useOrders(props);

  const hasFilter = useMemo(() => {
    return Boolean(
      props.searchTerm ||
        (props.statusFilter && props.statusFilter !== "all") ||
        (props.typeFilter && props.typeFilter !== "all") ||
        props.dateFrom ||
        props.dateTo ||
        props.priceRange ||
        props.freeShipping
    );
  }, [
    props.searchTerm,
    props.statusFilter,
    props.typeFilter,
    props.dateFrom,
    props.dateTo,
    props.priceRange,
    props.freeShipping,
  ]);

  if (loading) {
    return <LoadingSkeleton />;
  }

  if (error) {
    return (
      <div className="bg-gray-800 rounded-lg border border-red-700 p-8">
        <div className="text-center">
          <AlertCircle className="size-12 text-red-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-white mb-2">Lỗi tải đơn hàng</h3>
          <p className="text-gray-300">{error}</p>
        </div>
      </div>
    );
  }

  if (!orders || !Array.isArray(orders) || orders.length === 0) {
    return (
      <div className="bg-gray-800 rounded-lg border border-gray-700 p-8">
        <div className="text-center">
          <Package className="size-12 text-white mx-auto mb-4" />
          <h3 className="text-lg font-medium text-white mb-2">Không có đơn hàng nào</h3>
          <p className="text-gray-300">
            {hasFilter
              ? "Không tìm thấy đơn hàng phù hợp với bộ lọc"
              : "Chưa có đơn hàng nào được tạo"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
      <ul className="divide-y divide-gray-700 lg:hidden">
        {orders.map((order) => (
          <OrderCard key={order.id} order={order} />
        ))}
      </ul>
      <div className="hidden overflow-x-auto lg:block">
        <table className="min-w-full divide-y divide-gray-700">
          <thead className="bg-gray-700">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                <div className="flex items-center gap-2">
                  <Package className="size-4" />
                  Đơn hàng
                </div>
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                <div className="flex items-center gap-2">
                  <User className="size-4" />
                  Khách hàng
                </div>
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                <div className="flex items-center gap-2">
                  <MapPin className="size-4" />
                  Địa chỉ giao hàng
                </div>
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                <div className="flex items-center gap-2">
                  <CircleDollarSign className="size-4" />
                  Doanh số
                </div>
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                <div className="flex items-center gap-2">
                  <Calendar className="size-4" />
                  Ngày tạo
                </div>
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-white uppercase tracking-wider">
                Hành động
              </th>
            </tr>
          </thead>
          <tbody className="bg-gray-800 divide-y divide-gray-700">
            {orders.map((order) => (
              <OrderRow key={order.id} order={order} />
            ))}
          </tbody>
        </table>
      </div>

      {pagination.total_pages > 1 && (
        <div className="border-t border-gray-700 p-3 sm:mt-6 sm:pt-4">
          <Pagination data={pagination} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
}
