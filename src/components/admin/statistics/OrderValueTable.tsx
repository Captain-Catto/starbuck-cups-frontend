"use client";

import { useState } from "react";
import { OrderValueCustomersModal } from "./OrderValueCustomersModal";
import { OrderValueOrdersModal } from "./OrderValueOrdersModal";
import { formatK } from "@/lib/revenueFormula";
import { rangeLabel, type OrderValueRange } from "@/lib/orderValueRange";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export interface OrderValueStats {
  totalOrders: number;
  totalCustomers: number;
  totalRevenue: number;
  /** Lowest range first; an order is in one range only */
  levels: (OrderValueRange & { orders: number; customers: number; revenue: number })[];
}

const ALL_ORDERS: OrderValueRange = { from: 0, to: null };

const formatPercent = (part: number, total: number) =>
  `${(total ? (part / total) * 100 : 0).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%`;

/**
 * How often customers buy in each order value range. Amounts are doanh số in nghìn đ, like the
 * customer pages. A row opens the list of its customers; with `customer`, whose orders the table then covers,
 * it opens the orders themselves. `timeQuery` is the time the numbers cover, for the list of customers.
 */
export function OrderValueTable({
  data,
  customer,
  timeQuery = "",
}: {
  data: OrderValueStats;
  customer?: { id: string; year: number | null };
  timeQuery?: string;
}) {
  const period = !customer ? "trong khoảng thời gian đang xem" : customer.year === null ? "tất cả các năm" : `năm ${customer.year}`;
  const listName = customer ? "đơn" : "khách";
  // The range whose customers (or orders) are listed
  const [openRange, setOpenRange] = useState<OrderValueRange | null>(null);
  const closeList = () => setOpenRange(null);
  const rowLabel = (text: string, range: OrderValueRange, orders: number) =>
    !orders ? (
      text
    ) : (
      <button
        type="button"
        onClick={() => setOpenRange(range)}
        title={`Xem danh sách ${listName}`}
        className="cursor-pointer underline decoration-dotted underline-offset-4 hover:text-green-400"
      >
        {text}
      </button>
    );
  // The whole row can be clicked too; the button is what keyboards and screen readers use
  const rowProps = (range: OrderValueRange, orders: number) =>
    !orders ? {} : { onClick: () => setOpenRange(range), style: { cursor: "pointer" } };
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-white">Giá trị khách hay mua</CardTitle>
        <p className="text-sm text-gray-400">
          Theo doanh số từng đơn đã giao, {period}. Mỗi đơn chỉ nằm ở một dòng. Bấm vào một dòng để xem
          danh sách {listName}.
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
                {!customer && <th scope="col" className="px-2 sm:px-4 py-2 text-right font-medium">Số khách</th>}
                <th scope="col" className="py-2 pl-2 sm:pl-4 text-right font-medium">Doanh số</th>
              </tr>
            </thead>
            <tbody>
              {data.levels.map((level) => (
                <tr
                  key={level.from}
                  {...rowProps(level, level.orders)}
                  className={`border-b border-gray-700 text-gray-200 ${level.orders ? "hover:bg-gray-700/40" : ""}`}
                >
                  <th scope="row" className="py-3 pr-2 sm:pr-4 text-left font-medium text-white">
                    {rowLabel(rangeLabel(level), level, level.orders)}
                  </th>
                  <td className="px-2 sm:px-4 py-3 text-right">{level.orders}</td>
                  <td className="px-2 sm:px-4 py-3 text-right">{formatPercent(level.orders, data.totalOrders)}</td>
                  {!customer && <td className="px-2 sm:px-4 py-3 text-right">{level.customers}</td>}
                  <td className="py-3 pl-2 sm:pl-4 text-right font-bold text-green-400">{formatK(level.revenue)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr {...rowProps(ALL_ORDERS, data.totalOrders)} className="text-gray-400">
                <th scope="row" className="pt-3 pr-2 sm:pr-4 text-left font-medium">
                  {rowLabel("Tất cả đơn", ALL_ORDERS, data.totalOrders)}
                </th>
                <td className="px-2 sm:px-4 pt-3 text-right">{data.totalOrders}</td>
                <td className="px-2 sm:px-4 pt-3 text-right">{formatPercent(data.totalOrders, data.totalOrders)}</td>
                {!customer && <td className="px-2 sm:px-4 pt-3 text-right">{data.totalCustomers}</td>}
                <td className="pt-3 pl-2 sm:pl-4 text-right">{formatK(data.totalRevenue)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </CardContent>
      {openRange && !customer && <OrderValueCustomersModal range={openRange} timeQuery={timeQuery} onClose={closeList} />}
      {openRange && customer && (
        <OrderValueOrdersModal customerId={customer.id} year={customer.year} period={period} range={openRange} onClose={closeList} />
      )}
    </Card>
  );
}
