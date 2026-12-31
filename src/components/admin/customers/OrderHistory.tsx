"use client";

import OptimizedImage from "@/components/OptimizedImage";
import { Fragment, useReducer, useEffect, useCallback, useRef, useState } from "react";
import { useAppSelector } from "@/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { ChevronRight, Copy, Pencil } from "lucide-react";
import { Pagination } from "@/components/ui/Pagination";
import { getAdminToken } from "@/lib/admin-token";
import { formatPoints } from "@/lib/customerTier";
import { getFirstProductImage } from "@/lib/utils/image";
import { formatK, toThousands } from "@/lib/revenueFormula";
import { useRole } from "@/hooks/useRole";
import { PERMISSIONS } from "@/lib/permissions";
import { formatHot, hotColor } from "@/components/admin/products/ProductHotModal";
import { AddPurchaseForm, addressLabel, hotLabel, type EditablePurchase, type PurchaseHot } from "./AddPurchaseForm";

interface ProductSnapshot {
  id?: string;
  unitPrice?: number;
  /** Line total, when recorded from the customer page */
  totalPrice?: number;
  /** Doanh số as typed there, in nghìn đ ("1310-25+900") */
  revenueFormula?: string;
  /** Giảm giá / hỗ trợ on the line, VND */
  discount?: number;
  /** Độ hot rating (lô) it was sold at, when one was picked */
  hot?: PurchaseHot | null;
  price?: number;
  name: string;
  capacity?: {
    name: string;
  };
}

interface OrderItem {
  id: string;
  quantity: number;
  /** Độ cống hiến per unit when ordered (DECIMAL, arrives as a string) */
  contributionPoints?: number | string;
  productSnapshot: ProductSnapshot;
  product: {
    id: string;
    name: string;
    slug: string;
    unitPrice?: number | string;
    contributionPoints?: number | string;
    productImages?: { url: string; order: number }[];
    capacity: {
      name: string;
    };
  };
}

interface DeliveryAddress {
  addressId?: string;
  recipientName?: string | null;
  recipientPhone?: string | null;
  note?: string | null;
  addressLine?: string;
  address?: string;
  district?: string;
  city?: string;
  postalCode?: string;
}

interface Order {
  id: string;
  orderNumber?: string;
  status: string;
  orderType: string;
  totalAmount: number;
  notes?: string;
  createdAt: string;
  items: OrderItem[];
  deliveryAddress?: DeliveryAddress;
}

interface OrderHistoryData {
  items: Order[];
  customer: {
    id: string;
    name: string;
  };
  pagination: {
    current_page: number;
    per_page: number;
    total_pages: number;
    total_items: number;
    has_next: boolean;
    has_prev: boolean;
  };
}

interface OrderHistoryProps {
  customerId: string;
  itemsPerPage?: number;
  /** Called after a purchase is edited or deleted, so the stats above can refresh */
  onChanged?: () => void;
}

interface OrderState {
  data: OrderHistoryData | null;
  loading: boolean;
  error: string | null;
}

type OrderAction =
  | { type: "RESET"; customerId: string }
  | { type: "FETCH_START" }
  | { type: "FETCH_SUCCESS"; payload: OrderHistoryData }
  | { type: "FETCH_ERROR"; payload: string };

const initialOrderState: OrderState = {
  data: null,
  loading: true,
  error: null,
};

function orderReducer(state: OrderState, action: OrderAction): OrderState {
  switch (action.type) {
    case "RESET":
      return {
        data: null,
        loading: true,
        error: null,
      };
    case "FETCH_START":
      return {
        ...state,
        loading: true,
        error: null,
      };
    case "FETCH_SUCCESS":
      return {
        data: action.payload,
        loading: false,
        error: null,
      };
    case "FETCH_ERROR":
      return {
        ...state,
        loading: false,
        error: action.payload,
      };
    default:
      return state;
  }
}

// Money in nghìn đồng, like the spreadsheet ("1.285")
const formatCurrency = (amount: number) => formatK(amount);

const formatDay = (dateString: string) =>
  new Date(dateString).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" });

// Same table look as the customers list
const TH = "px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-white";
const TD = "px-6 py-4 align-middle";

/** Note the backend puts on purchases recorded without one */
const DEFAULT_MANUAL_NOTE = "Nhập tay từ trang khách hàng";

/** Purchases recorded from the customer page (MUA…) are edited here; other orders in the Orders page. */
const isManual = (order: Order) => Boolean(order.orderNumber?.startsWith("MUA"));

/** The độ hot (lô) a line was sold at: điểm and day, then số lượng nhập and note */
function HotAtPurchase({ hot }: { hot: PurchaseHot }) {
  return (
    <div className="w-36" title={hotLabel(hot)}>
      <div className="whitespace-nowrap">
        <b className={hotColor(hot.level)}>{formatHot(hot.level)}</b>
        {" · "}
        {hot.loggedOn.split("-").reverse().join("/")}
      </div>
      {(hot.quantity || hot.note) && (
        <div className="truncate text-xs text-gray-400">
          {[hot.quantity ? `nhập ${hot.quantity}` : "", hot.note].filter(Boolean).join(" · ")}
        </div>
      )}
    </div>
  );
}

function toEditable(order: Order): EditablePurchase {
  return {
    orderId: order.id,
    orderNumber: order.orderNumber,
    // The Vietnam day the purchase is dated
    date: new Date(Date.parse(order.createdAt) + 7 * 3600_000).toISOString().slice(0, 10),
    notes: order.notes && order.notes !== DEFAULT_MANUAL_NOTE ? order.notes : "",
    address: order.deliveryAddress ?? null,
    lines: order.items.map((item) => {
      const quantity = Number(item.quantity) || 1;
      const snap = item.productSnapshot ?? ({} as ProductSnapshot);
      const total = Number(snap.totalPrice ?? (Number(snap.unitPrice) || 0) * quantity) || 0;
      return {
        product: {
          // No product on a doanh số-only line: id stays empty and the name is its label
          id: item.product?.id ?? snap.id ?? "",
          name: item.product?.name ?? snap.name,
          unitPrice: item.product?.unitPrice,
          contributionPoints: item.product?.contributionPoints,
          productImages: item.product?.productImages,
        },
        quantity,
        formula: snap.revenueFormula || toThousands(total),
        points: Number(item.contributionPoints ?? 1) || 0,
        hot: snap.hot,
      };
    }),
  };
}

export function OrderHistory({
  customerId,
  itemsPerPage = 5,
  onChanged,
}: OrderHistoryProps) {
  const [state, dispatch] = useReducer(orderReducer, initialOrderState);
  const { can } = useRole();
  const canManage = can(PERMISSIONS.CUSTOMERS_MANAGE);
  const [editingId, setEditingId] = useState<string | null>(null);
  // Order being copied into a new purchase (form opens under that row)
  const [copyingId, setCopyingId] = useState<string | null>(null);
  // Orders whose detail (each product's doanh số, công thức, giảm, điểm, ghi chú) is open
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set());
  const toggleOpen = (id: string) =>
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const { data, loading, error } = state;

  const currentPageRef = useRef(1);

  // Reset when the customer changes (adjusting state during render, as React documents)
  const [prevCustomerId, setPrevCustomerId] = useState(customerId);
  if (customerId !== prevCustomerId) {
    setPrevCustomerId(customerId);
    dispatch({ type: "RESET", customerId });
  }

  // The first page is always the starting point for a customer. Declared before the fetch effect
  // below so it runs first.
  useEffect(() => {
    currentPageRef.current = 1;
  }, [customerId]);

  // hasToken only flips on login/logout; the token itself changes on every silent refresh
  const hasToken = useAppSelector((state) => Boolean(state.auth.token));

  const fetchOrders = useCallback(
    async (page: number) => {
      try {
        dispatch({ type: "FETCH_START" });

        const token = getAdminToken();
        if (!token) {
          throw new Error("No authentication token found");
        }

        const response = await fetch(
          `/api/admin/customers/${customerId}/orders?page=${page}&limit=${itemsPerPage}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch orders");
        }

        const result = await response.json();
        // product_snapshot and delivery_address are text columns, so the API can send them as JSON strings
        const payload = result.data as OrderHistoryData;
        for (const order of payload?.items ?? []) {
          if (typeof order.deliveryAddress === "string") {
            try {
              order.deliveryAddress = JSON.parse(order.deliveryAddress) ?? undefined;
            } catch {
              order.deliveryAddress = undefined;
            }
          }
          for (const item of order.items ?? []) {
            if (typeof item.productSnapshot === "string") {
              try {
                item.productSnapshot = JSON.parse(item.productSnapshot);
              } catch {
                item.productSnapshot = { name: "" };
              }
            }
          }
        }
        dispatch({ type: "FETCH_SUCCESS", payload });
      } catch (err) {
        dispatch({
          type: "FETCH_ERROR",
          payload: err instanceof Error ? err.message : "An error occurred",
        });
      }
    },
    [customerId, itemsPerPage]
  );

  useEffect(() => {
    // react-doctor-disable-next-line react-doctor/no-event-handler -- initialization fetch triggered by auth token and customer ID availability
    if (hasToken && customerId) {
      fetchOrders(1);
    }
  }, [customerId, hasToken, fetchOrders]);

  const goToPage = (page: number) => {
    if (page >= 1 && data && page <= data.pagination.total_pages) {
      currentPageRef.current = page;
      fetchOrders(page);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Lịch sử đơn hàng</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-20 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Lịch sử đơn hàng</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center text-red-500 py-8">
            <div className="text-lg font-medium mb-2">
              Lỗi khi tải lịch sử đơn hàng
            </div>
            <div className="text-sm">{error}</div>
            <button type="button"
              onClick={() => fetchOrders(currentPageRef.current)}
              className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
            >
              Thử lại
            </button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!data || !data.items.length) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Lịch sử đơn hàng</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center text-gray-500 py-8">
            Chưa có đơn hàng nào
          </div>
        </CardContent>
      </Card>
    );
  }

  const editingOrder = editingId ? data.items.find((o) => o.id === editingId) : undefined;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Lịch sử đơn hàng</CardTitle>
      </CardHeader>
      <CardContent>
        {/* One row per order; columns in the same order as the stats card: Doanh số, SL SP, Độ CH */}
        <div className="overflow-x-auto rounded-lg border border-gray-700">
          <table className="min-w-full divide-y divide-gray-700">
            <thead className="bg-gray-700">
              <tr>
                <th className={TH}>Ngày</th>
                <th className={TH}>Sản phẩm</th>
                <th className={TH}>Doanh số</th>
                <th className={TH}>Số lượng SP</th>
                <th className={TH}>Độ CH</th>
                {canManage && <th className={`${TH} text-right`}>Hành động</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700 bg-gray-800">
              {data.items.map((order) => {
                const qty = order.items.reduce((n, i) => n + (Number(i.quantity) || 0), 0);
                const points = order.items.reduce(
                  (n, i) => n + (Number(i.contributionPoints ?? 1) || 0) * (Number(i.quantity) || 0),
                  0
                );
                const discount = order.items.reduce((n, i) => n + (Number(i.productSnapshot?.discount) || 0), 0);
                const manual = isManual(order);
                const note = order.notes && order.notes !== DEFAULT_MANUAL_NOTE ? order.notes : "";

                if (order.id === editingId && editingOrder) {
                  return (
                    <tr key={order.id}>
                      <td colSpan={canManage ? 6 : 5} className="p-3">
                        <AddPurchaseForm
                          customerId={customerId}
                          editing={toEditable(editingOrder)}
                          onClose={() => setEditingId(null)}
                          onAdded={() => {
                            fetchOrders(currentPageRef.current);
                            onChanged?.();
                          }}
                        />
                      </td>
                    </tr>
                  );
                }

                const isOpen = openIds.has(order.id);
                return (
                  <Fragment key={order.id}>
                  <tr
                    className={`cursor-pointer hover:bg-gray-700 ${isOpen ? "bg-gray-700/60" : ""}`}
                    onClick={() => toggleOpen(order.id)}
                    title={isOpen ? "Bấm để thu gọn" : "Bấm để xem chi tiết"}
                  >
                    <td className={`${TD} whitespace-nowrap`}>
                      <div className="flex items-center gap-1 text-sm font-medium text-white">
                        <ChevronRight className={`size-4 text-gray-400 transition-transform ${isOpen ? "rotate-90" : ""}`} />
                        {formatDay(order.createdAt)}
                      </div>
                      <div className="text-sm text-gray-400">#{order.orderNumber || order.id.substring(0, 8)}</div>
                    </td>
                    <td className={`${TD} text-sm`}>
                      <div className="space-y-1">
                        {order.items.map((item) => {
                          const name = item.product?.name || item.productSnapshot?.name || "Sản phẩm";
                          const image = getFirstProductImage(item.product?.productImages);
                          const q = Number(item.quantity) || 0;
                          return (
                            <div key={item.id} className="flex items-center gap-2">
                              {image ? (
                                              <OptimizedImage src={image.url} alt="" width={32} height={32} className="size-8 shrink-0 rounded object-cover" />
                              ) : (
                                <div className="size-8 shrink-0 rounded bg-gray-700" />
                              )}
                              <div className="min-w-0 sm:flex sm:items-center sm:gap-2">
                                <div className="line-clamp-1 text-gray-200" title={name}>
                                  {name}
                                  {q > 1 && <span className="ml-1 text-gray-400">×{q}</span>}
                                </div>
                                {item.productSnapshot?.hot && (
                                  <span
                                    title={`Độ hot lúc mua: ${hotLabel(item.productSnapshot.hot)}`}
                                    className={`inline-block shrink-0 whitespace-nowrap rounded-md border border-gray-600 px-1.5 py-0.5 text-xs font-semibold tabular-nums ${hotColor(item.productSnapshot.hot.level)}`}
                                  >
                                    Hot {formatHot(item.productSnapshot.hot.level)}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </td>
                    <td className={`${TD} whitespace-nowrap`}>
                      <div className="text-sm font-medium text-white">{formatCurrency(Number(order.totalAmount) || 0)}</div>
                    </td>
                    <td className={`${TD} whitespace-nowrap`}>
                      <div className="text-sm font-medium text-white">{qty}</div>
                    </td>
                    <td className={`${TD} whitespace-nowrap`}>
                      <div className="text-sm font-medium text-white">{formatPoints(points)}</div>
                    </td>
                    {canManage && (
                      <td className={`${TD} whitespace-nowrap text-right`}>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingId(null);
                            setCopyingId(order.id);
                          }}
                          className="mr-2 inline-flex items-center gap-1 rounded-md border border-gray-600 px-2 py-1 text-xs text-gray-200 hover:bg-gray-700"
                          title="Tạo đơn mới với cùng sản phẩm, số lượng, doanh số (ngày hôm nay)"
                        >
                          <Copy className="size-3.5" />
                          Nhân bản
                        </button>
                        {manual ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setCopyingId(null);
                              setEditingId(order.id);
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-gray-600 px-2 py-1 text-xs text-gray-200 hover:bg-gray-700"
                          >
                            <Pencil className="size-3.5" />
                            Sửa
                          </button>
                        ) : (
                          <Link
                            href={`/admin/orders/${order.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 rounded-md border border-gray-600 px-2 py-1 text-xs text-gray-200 hover:bg-gray-700"
                            title="Đơn tạo từ trang Đơn hàng, sửa ở đó"
                          >
                            <Pencil className="size-3.5" />
                            Sửa
                          </Link>
                        )}
                      </td>
                    )}
                  </tr>
                  {copyingId === order.id && (
                    <tr>
                      <td colSpan={canManage ? 6 : 5} className="p-3">
                        <AddPurchaseForm
                          customerId={customerId}
                          copyFrom={toEditable(order)}
                          onClose={() => setCopyingId(null)}
                          onAdded={() => {
                            // The new order is dated today, so it shows on the first page
                            currentPageRef.current = 1;
                            fetchOrders(1);
                            onChanged?.();
                          }}
                        />
                      </td>
                    </tr>
                  )}
                  {isOpen && (
                    <tr className="bg-gray-900/40">
                      <td colSpan={canManage ? 6 : 5} className="px-6 py-3">
                        {/* Detail: each product with its doanh số, how it was typed, giảm and điểm. Narrow product
                            column and roomy number columns, so the numbers sit next to the name instead of far right. */}
                        <table className="text-sm">
                          <thead className="whitespace-nowrap text-left text-xs text-gray-400">
                            <tr>
                              <th className="py-1 pr-6 font-medium">Sản phẩm</th>
                              <th className="hidden px-4 py-1 font-medium sm:table-cell">Độ hot lúc mua</th>
                              <th className="px-4 py-1 text-right font-medium">SL</th>
                              <th className="px-4 py-1 text-right font-medium">Doanh số</th>
                              <th className="px-4 py-1 font-medium">Công thức (nghìn đ)</th>
                              <th className="px-4 py-1 text-right font-medium">Giảm / hỗ trợ</th>
                              <th className="px-4 py-1 text-right font-medium">Độ CH</th>
                            </tr>
                          </thead>
                          <tbody>
                            {order.items.map((item) => {
                              const q = Number(item.quantity) || 0;
                              const snap = item.productSnapshot;
                              const lineTotal = Number(snap?.totalPrice ?? (Number(snap?.unitPrice || snap?.price) || 0) * q) || 0;
                              const lineDiscount = Number(snap?.discount) || 0;
                              return (
                                <tr key={item.id} className="border-t border-gray-700/60">
                                  <td className="py-1.5 pr-6 text-gray-200">
                                    <div className="max-w-md truncate" title={item.product?.name || snap?.name}>
                                      {item.product?.name || snap?.name || "Sản phẩm"}
                                    </div>
                                    {snap?.hot && (
                                      <div className="mt-1 flex gap-2 sm:hidden">
                                        <span className="text-xs leading-5 text-gray-400">Độ hot</span>
                                        <HotAtPurchase hot={snap.hot} />
                                      </div>
                                    )}
                                  </td>
                                  <td className="hidden px-4 py-1.5 text-gray-200 sm:table-cell">
                                    {snap?.hot ? <HotAtPurchase hot={snap.hot} /> : "—"}
                                  </td>
                                  <td className="px-4 py-1.5 text-right text-gray-200">{q}</td>
                                  <td className="whitespace-nowrap px-4 py-1.5 text-right text-white">{formatCurrency(lineTotal)}</td>
                                  <td className="whitespace-nowrap px-4 py-1.5 font-mono font-semibold text-white">
                                    {snap?.revenueFormula || "—"}
                                  </td>
                                  <td className="whitespace-nowrap px-4 py-1.5 text-right text-amber-300">
                                    {lineDiscount > 0 ? formatCurrency(lineDiscount) : "—"}
                                  </td>
                                  <td className="px-4 py-1.5 text-right text-gray-200">
                                    {formatPoints((Number(item.contributionPoints ?? 1) || 0) * q)}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                        {discount > 0 && (
                          <div className="mt-2 text-sm text-amber-300">Đơn này giảm / hỗ trợ khách: {formatCurrency(discount)}</div>
                        )}
                        {order.deliveryAddress && (order.deliveryAddress.addressLine || order.deliveryAddress.address) && (
                          <div className="mt-1 text-sm text-gray-300">
                            Địa chỉ:{" "}
                            {addressLabel({
                              ...order.deliveryAddress,
                              addressLine: order.deliveryAddress.addressLine || order.deliveryAddress.address,
                            })}
                          </div>
                        )}
                        {note && <div className="mt-1 text-sm text-gray-400">Ghi chú: {note}</div>}
                      </td>
                    </tr>
                  )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {data.pagination.total_pages > 1 && (
          <div className="mt-6 pt-4 border-t border-gray-700">
            <Pagination data={data.pagination} onPageChange={goToPage} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
