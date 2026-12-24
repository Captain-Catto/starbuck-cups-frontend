"use client";

import { formatK } from "@/lib/revenueFormula";

import { useReducer, useEffect, useCallback, useState, useRef } from "react";
import { useAppSelector } from "@/store";
import { OrderHistory } from "./OrderHistory";
import { AddPurchaseForm } from "./AddPurchaseForm";
import { useRole } from "@/hooks/useRole";
import { PERMISSIONS } from "@/lib/permissions";
import { AddressManager } from "./AddressManager";
import { CustomerInfoManager } from "./CustomerInfoManager";
import { OrderValueTable, type OrderValueStats } from "@/components/admin/statistics/OrderValueTable";
import { getAdminToken } from "@/lib/admin-token";
import { useTierThresholds } from "@/hooks/admin/useTierThresholds";
import { currentVnYear, customerTier, formatPoints, formatRate, giftRate, giftValue } from "@/lib/customerTier";


interface Customer {
  id: string;
  messengerId?: string | null;
  zaloId?: string | null;
  fullName: string;
  notes?: string | null;
  isVip?: boolean;
  createdAt: string;
  updatedAt: string;
  createdByAdminId: string;
  createdByAdmin: {
    username: string;
    email: string;
  };
  addresses: Array<{
    id: string;
    customerId: string;
    addressLine: string;
    district?: string | null;
    city: string;
    postalCode?: string | null;
    isDefault: boolean;
    createdAt: string;
    updatedAt: string;
  }>;
  orders?: Array<{
    id: string;
    createdAt: string;
    status?: string;
    totalAmount?: number;
  }>;
  _count?: {
    orders: number;
  };
  /** Order numbers for the requested year (or all time when year is null) */
  stats?: {
    year: number | null;
    orderCount: number;
    totalSpent: number;
    productCount: number;
    contributionPoints: number | string;
    /** This customer's delivered orders above each value; missing when the backend is older than this page */
    orderValues?: OrderValueStats;
  };
}

interface CustomerState {
  customer: Customer | null;
  loading: boolean;
  error: string | null;
}

type CustomerAction =
  | { type: "RESET"; customerId: string }
  | { type: "FETCH_START" }
  | { type: "FETCH_SUCCESS"; payload: Customer }
  | { type: "FETCH_ERROR"; payload: string }
  | { type: "SET_STATS"; payload: Customer["stats"] }
  | { type: "SET_LOADING"; payload: boolean };

const initialCustomerState: CustomerState = {
  customer: null,
  loading: true,
  error: null,
};

function customerReducer(state: CustomerState, action: CustomerAction): CustomerState {
  switch (action.type) {
    case "RESET":
      return {
        customer: null,
        loading: true,
        error: null,
      };
    case "FETCH_START":
      // Only the first load shows the page skeleton; later refetches update in place
      return {
        ...state,
        loading: state.customer === null,
        error: null,
      };
    case "FETCH_SUCCESS":
      return {
        customer: action.payload,
        loading: false,
        error: null,
      };
    case "FETCH_ERROR":
      return {
        ...state,
        loading: false,
        error: action.payload,
      };
    case "SET_STATS":
      return state.customer
        ? { ...state, customer: { ...state.customer, stats: action.payload } }
        : state;
    case "SET_LOADING":
      return {
        ...state,
        loading: action.payload,
      };
    default:
      return state;
  }
}

interface CustomerDetailProps {
  customerId: string;
}

export function CustomerDetail({ customerId }: CustomerDetailProps) {
  const [year, setYear] = useState(String(currentVnYear()));
  // Read by fetchCustomer so a year change doesn't reload the whole customer
  const yearRef = useRef(year);
  const [statsLoading, setStatsLoading] = useState(false);
  const statsRequest = useRef(0);
  const { thresholds } = useTierThresholds();
  const { can } = useRole();
  // Bumped after a purchase is added so the order history reloads
  const [historyKey, setHistoryKey] = useState(0);
  const [state, dispatch] = useReducer(customerReducer, initialCustomerState);
  const { customer, loading, error } = state;

  // Reset when the customer changes (adjusting state during render, as React documents)
  const [prevCustomerId, setPrevCustomerId] = useState(customerId);
  if (customerId !== prevCustomerId) {
    setPrevCustomerId(customerId);
    dispatch({ type: "RESET", customerId });
  }

  // hasToken only flips on login/logout; the token itself changes on every silent refresh
  const hasToken = useAppSelector((state) => Boolean(state.auth.token));
  const sessionChecked = useAppSelector((state) => state.auth.sessionChecked);

  const fetchCustomer = useCallback(async () => {
    const token = getAdminToken();
    if (!token) return;
    try {
      dispatch({ type: "FETCH_START" });

      const headers: HeadersInit = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      };

      const response = await fetch(`/api/admin/customers/${customerId}?year=${yearRef.current}`, {
        headers,
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to fetch customer");
      }

      dispatch({ type: "FETCH_SUCCESS", payload: data.data });
    } catch (error) {
      dispatch({
        type: "FETCH_ERROR",
        payload: error instanceof Error ? error.message : "Failed to fetch customer",
      });
    }
  }, [customerId]);

  // Changing the year only refetches the numbers in the stats card
  const changeYear = async (nextYear: string) => {
    setYear(nextYear);
    yearRef.current = nextYear;
    const token = getAdminToken();
    if (!token) return;
    const requestId = ++statsRequest.current;
    setStatsLoading(true);
    try {
      const response = await fetch(`/api/admin/customers/${customerId}?year=${nextYear}`, {
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (requestId !== statsRequest.current) return;
      if (response.ok && data.success) dispatch({ type: "SET_STATS", payload: data.data.stats });
    } catch {
      // Keep the previous numbers if the request fails
    } finally {
      if (requestId === statsRequest.current) setStatsLoading(false);
    }
  };

  useEffect(() => {
    if (sessionChecked) {
      if (hasToken) {
        fetchCustomer();
      } else {
        dispatch({ type: "SET_LOADING", payload: false });
      }
    }
  }, [sessionChecked, hasToken, fetchCustomer]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-6 bg-gray-600 rounded w-1/4"></div>
            <div className="space-y-3">
              <div className="h-4 bg-gray-600 rounded w-3/4"></div>
              <div className="h-4 bg-gray-600 rounded w-1/2"></div>
              <div className="h-4 bg-gray-600 rounded w-2/3"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
        <div className="text-center text-red-400">
          <div className="text-lg font-medium mb-2 text-white">
            Lỗi khi tải thông tin khách hàng
          </div>
          <div className="text-sm">{error}</div>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
        <div className="text-center text-gray-400">
          Không tìm thấy thông tin khách hàng
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* First thing on the page: record products this customer bought */}
      {can(PERMISSIONS.CUSTOMERS_MANAGE) && (
        <AddPurchaseForm
          customerId={customerId}
          onAdded={() => {
            fetchCustomer();
            setHistoryKey((k) => k + 1);
          }}
        />
      )}

      {/* Customer Overview */}
      <CustomerInfoManager
        customer={customer}
        onCustomerUpdate={fetchCustomer}
      />

      {/* The separate phone list is hidden: each address now carries its recipient's name and phone */}

      {/* Addresses */}
      <AddressManager customerId={customerId} />

      {/* Order Statistics: doanh số, sản phẩm, độ cống hiến, quà and cấp bậc for the chosen year */}
      <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 className="text-lg font-semibold text-white">Thống kê khách hàng</h3>
          <select
            aria-label="Năm thống kê"
            value={year}
            onChange={(e) => changeYear(e.target.value)}
            className="rounded-lg border border-gray-600 bg-gray-700 px-3 py-1.5 text-sm text-white"
          >
            {Array.from({ length: Math.max(1, currentVnYear() - 2024 + 1) }, (_, i) => String(currentVnYear() - i)).map(
              (y) => (
                <option key={y} value={y}>
                  Năm {y}
                </option>
              )
            )}
            <option value="all">Tất cả các năm</option>
          </select>
        </div>

        {(() => {
          const s = customer.stats;
          const tier = customerTier(s?.totalSpent, thresholds);
          const cells: [string, React.ReactNode][] = [
            ["Doanh số", formatK(s?.totalSpent ?? 0)],
            ["Số lượng SP", s?.productCount ?? 0],
            ["Độ cống hiến", `${formatPoints(s?.contributionPoints)} điểm`],
            [
              `Trị giá quà (${formatRate(giftRate(s?.totalSpent, thresholds))} × CH/SL)`,
              formatK(giftValue(s, thresholds)),
            ],
            [
              "Cấp bậc",
              <span key="tier" title={tier.title} className={`inline-flex rounded-full border px-2.5 py-1 text-sm font-semibold ${tier.className}`}>
                {tier.label}
              </span>,
            ],
            ["Số đơn", s?.orderCount ?? customer._count?.orders ?? 0],
          ];
          return (
            <div
              aria-busy={statsLoading}
              className={`grid grid-cols-2 gap-4 md:grid-cols-3 transition-opacity ${statsLoading ? "opacity-50" : ""}`}
            >
              {cells.map(([label, value]) => (
                <div key={label} className="rounded-lg bg-gray-900/50 p-3 text-center">
                  <div className="text-xl font-bold text-white">{value}</div>
                  <div className="mt-1 text-sm text-gray-400">{label}</div>
                </div>
              ))}
            </div>
          );
        })()}
        <p className="mt-3 text-xs text-gray-500">
          Doanh số, số sản phẩm và độ cống hiến chỉ tính đơn đã giao.
        </p>

        {customer.notes && (
          <div className="mt-4 pt-4 border-t border-gray-600">
            <h4 className="font-medium text-white mb-2">Ghi chú</h4>
            <p className="text-sm text-gray-300">{customer.notes}</p>
          </div>
        )}
      </div>

      {/* Order values this customer usually buys at, for the year chosen above */}
      {customer.stats?.orderValues && (
        <div aria-busy={statsLoading} className={`transition-opacity ${statsLoading ? "opacity-50" : ""}`}>
          <OrderValueTable
            data={customer.stats.orderValues}
            period={customer.stats.year === null ? "tất cả các năm" : `năm ${customer.stats.year}`}
          />
        </div>
      )}

      {/* Order History Section */}
      <OrderHistory key={historyKey} customerId={customerId} itemsPerPage={20} onChanged={fetchCustomer} />
    </div>
  );
}
