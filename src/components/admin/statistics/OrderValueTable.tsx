"use client";

import { useState } from "react";
import { OrderValueCustomersModal } from "./OrderValueCustomersModal";
import { formatK } from "@/lib/revenueFormula";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export interface OrderValueStats {
  totalOrders: number;
  totalCustomers: number;
  totalRevenue: number;
  /** Orders worth more than `above` (VND), lowest mark first */
  levels: { above: number; orders: number; customers: number; revenue: number }[];
}

const formatPercent = (part: number, total: number) =>
  `${(total ? (part / total) * 100 : 0).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%`;

/**
 * How often customers buy above each order value. Amounts are doanh số in nghìn đ, like the
 * customer pages. A row opens the list of its customers, except with `period`, when it covers one customer.
 */
export function OrderValueTable({ data, period }: { data: OrderValueStats; period?: string }) {
  const oneCustomer = period !== undefined;
  // The mark (VND, 0 = every order) whose customers are listed
  const [openMark, setOpenMark] = useState<number | null>(null);
  const rowLabel = (text: string, mark: number, customers: number) =>
    oneCustomer || !customers ? (
      text
    ) : (
      <button
        type="button"
        onClick={() => setOpenMark(mark)}
        title="Xem danh sách khách"
        className="cursor-pointer underline decoration-dotted underline-offset-4 hover:text-green-400"
      >
        {text}
      </button>
    );
  // The whole row can be clicked too; the button is what keyboards and screen readers use
  const rowProps = (mark: number, customers: number) =>
    oneCustomer || !customers ? {} : { onClick: () => setOpenMark(mark), style: { cursor: "pointer" } };
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-white">Giá trị khách hay mua</CardTitle>
        <p className="text-sm text-gray-400">
          Theo doanh số từng đơn đã giao, {period ?? "từ trước tới nay"}. Đơn trên {formatK(5_000_000)} cũng được tính ở
          các mốc thấp hơn.{!oneCustomer && " Bấm vào một dòng để xem danh sách khách."}
        </p>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-sm">
            <thead>
              <tr className="border-b border-gray-700 text-gray-400">
                <th scope="col" className="py-2 pr-2 sm:pr-4 text-left font-medium">Giá trị đơn</th>
                <th scope="col" className="px-2 sm:px-4 py-2 text-right font-medium">Số đơn</th>
                <th scope="col" className="px-2 sm:px-4 py-2 text-right font-medium">Tỷ lệ</th>
                {!oneCustomer && <th scope="col" className="px-2 sm:px-4 py-2 text-right font-medium">Số khách</th>}
                <th scope="col" className="py-2 pl-2 sm:pl-4 text-right font-medium">Doanh số</th>
              </tr>
            </thead>
            <tbody>
              {data.levels.map((level) => (
                <tr
                  key={level.above}
                  {...rowProps(level.above, level.customers)}
                  className={`border-b border-gray-700 text-gray-200 ${oneCustomer ? "" : "hover:bg-gray-700/40"}`}
                >
                  <th scope="row" className="py-3 pr-2 sm:pr-4 text-left font-medium text-white">
                    {rowLabel(`Trên ${formatK(level.above)}`, level.above, level.customers)}
                  </th>
                  <td className="px-2 sm:px-4 py-3 text-right">{level.orders}</td>
                  <td className="px-2 sm:px-4 py-3 text-right">{formatPercent(level.orders, data.totalOrders)}</td>
                  {!oneCustomer && <td className="px-2 sm:px-4 py-3 text-right">{level.customers}</td>}
                  <td className="py-3 pl-2 sm:pl-4 text-right font-bold text-green-400">{formatK(level.revenue)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr {...rowProps(0, data.totalCustomers)} className="text-gray-400">
                <th scope="row" className="pt-3 pr-2 sm:pr-4 text-left font-medium">
                  {rowLabel("Tất cả đơn", 0, data.totalCustomers)}
                </th>
                <td className="px-2 sm:px-4 pt-3 text-right">{data.totalOrders}</td>
                <td className="px-2 sm:px-4 pt-3 text-right">{formatPercent(data.totalOrders, data.totalOrders)}</td>
                {!oneCustomer && <td className="px-2 sm:px-4 pt-3 text-right">{data.totalCustomers}</td>}
                <td className="pt-3 pl-2 sm:pl-4 text-right">{formatK(data.totalRevenue)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </CardContent>
      {openMark !== null && <OrderValueCustomersModal above={openMark} onClose={() => setOpenMark(null)} />}
    </Card>
  );
}
