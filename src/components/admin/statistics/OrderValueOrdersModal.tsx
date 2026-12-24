"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { ModalBackdrop } from "@/components/admin/ModalBackdrop";
import OptimizedImage from "@/components/OptimizedImage";
import { getAdminAuthHeaders } from "@/lib/admin-token";
import { formatK } from "@/lib/revenueFormula";
import { rangeLabel, type OrderValueRange } from "@/lib/orderValueRange";
import { getFirstProductImage } from "@/lib/utils/image";

interface CustomerOrder {
  id: string;
  orderNumber?: string;
  totalAmount: number | string;
  createdAt: string;
  items: {
    id: string;
    quantity: number | string;
    productSnapshot?: { name?: string } | null;
    product?: { name: string; productImages?: { url: string; order: number }[] } | null;
  }[];
}

const MAX_ORDERS = 200;

const formatDay = (date: string) =>
  new Date(date).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" });

interface OrderValueOrdersModalProps {
  customerId: string;
  /** null = every year */
  year: number | null;
  /** The year in words, as the table shows it */
  period: string;
  range: OrderValueRange;
  onClose: () => void;
}

/** One customer's delivered orders behind a row of their order value table. A range from 0 means every order. */
export function OrderValueOrdersModal({ customerId, year, period, range, onClose }: OrderValueOrdersModalProps) {
  const { from, to } = range;
  const [result, setResult] = useState<{ orders: CustomerOrder[]; total: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let cancelled = false;
    const query = new URLSearchParams({ status: "DELIVERED", limit: String(MAX_ORDERS), valueFrom: String(from) });
    if (to !== null) query.set("valueTo", String(to));
    if (year !== null) query.set("year", String(year));
    fetch(`/api/admin/customers/${customerId}/orders?${query}`, { headers: getAdminAuthHeaders() })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok || !body?.success) throw new Error();
        if (!cancelled) setResult({ orders: body.data.items, total: body.data.pagination.total_items });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [customerId, year, from, to]);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <ModalBackdrop className="p-4">
      {/* Clicking outside the dialog closes it; keyboard users have Escape and the close button */}
      <div className="absolute inset-0" aria-hidden="true" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-value-orders-title"
        className="motion-dialog relative flex max-h-[85vh] w-full max-w-xl flex-col rounded-lg border border-gray-700 bg-gray-800 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-gray-700 p-4">
          <div>
            <h3 id="order-value-orders-title" className="text-lg font-semibold text-white">
              {from ? `Đơn ${rangeLabel(range).replace("Từ", "từ")}` : "Tất cả đơn đã giao"}
              {result && ` (${result.total})`}
            </h3>
            <p className="mt-1 text-sm text-gray-400">
              Đơn đã giao, {period}.
              {result && result.total > result.orders.length && ` Đang hiện ${result.orders.length} đơn mới nhất.`}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="cursor-pointer rounded p-1 text-gray-400 hover:bg-gray-700 hover:text-white"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-4">
          {failed && <p className="py-6 text-center text-red-400">Không tải được danh sách đơn, thử đóng rồi mở lại.</p>}
          {!failed && !result && <p className="py-6 text-center text-gray-400">Đang tải…</p>}
          {result?.orders.length === 0 && <p className="py-6 text-center text-gray-400">Chưa có đơn nào.</p>}
          <ul className="space-y-2">
            {result?.orders.map((order) => (
              <li key={order.id} className="rounded-lg bg-gray-900/50 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-medium text-white">{formatDay(order.createdAt)}</div>
                    <div className="break-all text-sm text-gray-400">#{order.orderNumber || order.id.slice(0, 8)}</div>
                  </div>
                  <div className="shrink-0 font-bold text-green-400">{formatK(Number(order.totalAmount) || 0)}</div>
                </div>
                <ul className="mt-2 space-y-1.5 border-t border-gray-700/60 pt-2">
                  {order.items.map((item) => {
                    const image = getFirstProductImage(item.product?.productImages);
                    return (
                      <li key={item.id} className="flex items-center gap-2 text-sm text-gray-200">
                        {image ? (
                          <OptimizedImage src={image.url} alt="" width={32} height={32} className="size-8 shrink-0 rounded object-cover" />
                        ) : (
                          <span className="size-8 shrink-0 rounded bg-gray-700" />
                        )}
                        <span className="min-w-0 flex-1 break-words">
                          {item.product?.name || item.productSnapshot?.name || "Sản phẩm"}
                        </span>
                        <span className="shrink-0 text-gray-400">×{Number(item.quantity) || 0}</span>
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </ModalBackdrop>
  );
}
