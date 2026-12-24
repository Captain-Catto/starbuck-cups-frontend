"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { ModalBackdrop } from "@/components/admin/ModalBackdrop";
import { getAdminAuthHeaders } from "@/lib/admin-token";
import { formatK } from "@/lib/revenueFormula";

interface OrderValueCustomer {
  id: string;
  name: string;
  phone: string | null;
  orders: number;
  revenue: number;
}

/** The customers behind one row of the order value table. `above` is in VND; 0 means every order. */
export function OrderValueCustomersModal({ above, onClose }: { above: number; onClose: () => void }) {
  const [customers, setCustomers] = useState<OrderValueCustomer[] | null>(null);
  const [failed, setFailed] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/admin/dashboard/order-value-customers?above=${above}`, { headers: getAdminAuthHeaders() })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok || !result?.success) throw new Error();
        if (!cancelled) setCustomers(result.data);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [above]);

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
        aria-labelledby="order-value-customers-title"
        className="motion-dialog relative flex max-h-[85vh] w-full max-w-xl flex-col rounded-lg border border-gray-700 bg-gray-800 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-gray-700 p-4">
          <div>
            <h3 id="order-value-customers-title" className="text-lg font-semibold text-white">
              {above ? `Khách có đơn trên ${formatK(above)}` : "Khách có đơn đã giao"}
              {customers && ` (${customers.length})`}
            </h3>
            <p className="mt-1 text-sm text-gray-400">
              {above ? "Số đơn và doanh số chỉ tính các đơn trên mốc này." : "Tính tất cả đơn đã giao."}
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
          {failed && <p className="py-6 text-center text-red-400">Không tải được danh sách khách, thử đóng rồi mở lại.</p>}
          {!failed && !customers && <p className="py-6 text-center text-gray-400">Đang tải…</p>}
          {customers?.length === 0 && <p className="py-6 text-center text-gray-400">Chưa có khách nào.</p>}
          <ul className="space-y-2">
            {customers?.map((c, i) => (
              <li key={c.id}>
                <Link
                  href={`/admin/customers/${c.id}`}
                  className="flex items-center gap-3 rounded-lg bg-gray-900/50 p-3 transition-colors hover:bg-gray-700"
                >
                  <span className="w-6 shrink-0 text-center text-sm text-gray-400">{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block break-words font-medium text-white">{c.name || "Chưa có tên"}</span>
                    <span className="block text-sm text-gray-400">{c.phone || "Chưa có số điện thoại"}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block font-bold text-green-400">{formatK(c.revenue)}</span>
                    <span className="block text-sm text-gray-400">{c.orders} đơn</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </ModalBackdrop>
  );
}
