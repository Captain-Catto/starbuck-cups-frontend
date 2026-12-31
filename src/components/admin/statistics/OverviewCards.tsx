import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatK } from "@/lib/revenueFormula";
import {
  TrendingUp,
  TrendingDown,
  Package,
  DollarSign,
  ShoppingCart,
  AlertTriangle,
} from "lucide-react";

interface OverviewData {
  totalProductsSold: number;
  totalRevenue: number;
  currentPeriodSales: number;
  currentPeriodRevenue: number;
  currentPeriodOrders: number;
  salesGrowth: number;
  revenueGrowth: number;
  ordersGrowth: number;
}

interface OverviewCardsProps {
  data: OverviewData;
  period: string;
  /** The chosen day ("YYYY-MM-DD"), when one is picked instead of a period */
  date?: string;
  /** With date: the last day of the chosen range */
  dateTo?: string;
  lowStockCount: number;
}

const numberFormatter = new Intl.NumberFormat("vi-VN");

const formatNumber = (num: number) => numberFormatter.format(num);

/** "hôm nay", "tuần này", "tháng này", "năm này" */
const getPeriodLabel = (period: string) => {
  switch (period) {
    case "day":
      return "hôm nay";
    case "week":
      return "tuần này";
    case "month":
      return "tháng này";
    case "year":
      return "năm này";
    default:
      return "tháng này";
  }
};

const GrowthIndicator = ({ value }: { value: number }) => {
  const isPositive = value >= 0;
  const Icon = isPositive ? TrendingUp : TrendingDown;
  const colorClass = isPositive ? "text-green-400" : "text-red-400";

  return (
    <div className={`flex items-center ${colorClass}`}>
      <Icon className="size-4 mr-1" />
      <span className="text-sm font-medium">
        {isPositive ? "+" : ""}
        {value}%
      </span>
    </div>
  );
};

export function OverviewCards({
  data,
  period,
  date,
  dateTo,
  lowStockCount,
}: OverviewCardsProps) {
  const day = (value: string) => value.split("-").reverse().join("/");
  const periodLabel = !date ? getPeriodLabel(period) : dateTo ? `${day(date)} – ${day(dateTo)}` : `ngày ${day(date)}`;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-gray-300">
            Tổng sản phẩm đã bán
          </CardTitle>
          <Package className="size-4 text-gray-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-white">
            {formatNumber(data.totalProductsSold)}
          </div>
          <p className="text-xs text-gray-400">
            {formatNumber(data.currentPeriodSales)} trong {periodLabel}
          </p>
          <GrowthIndicator value={data.salesGrowth} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-gray-300">
            Tổng doanh số
          </CardTitle>
          <DollarSign className="size-4 text-gray-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-white">
            {formatK(data.totalRevenue)}
          </div>
          <p className="text-xs text-gray-400">
            {formatK(data.currentPeriodRevenue)} trong {periodLabel}
          </p>
          <GrowthIndicator value={data.revenueGrowth} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-gray-300">
            Đơn hàng {periodLabel}
          </CardTitle>
          <ShoppingCart className="size-4 text-gray-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-white">
            {formatNumber(data.currentPeriodOrders)}
          </div>
          <GrowthIndicator value={data.ordersGrowth} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-gray-300">
            Sản phẩm sắp hết hàng
          </CardTitle>
          <AlertTriangle className="size-4 text-gray-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-red-400">{lowStockCount}</div>
          <p className="text-xs text-gray-400">Sản phẩm còn 1 cái trở xuống</p>
        </CardContent>
      </Card>
    </div>
  );
}
