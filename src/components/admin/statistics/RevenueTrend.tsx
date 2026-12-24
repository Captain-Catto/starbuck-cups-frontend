import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatK } from "@/lib/revenueFormula";

interface RevenueTrendItem {
  period: string;
  revenue: number;
}

interface RevenueTrendProps {
  data: RevenueTrendItem[];
  period: string;
}

export function RevenueTrend({ data, period }: RevenueTrendProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-white">Xu hướng doanh số</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {data.length === 0 && <p className="text-sm text-gray-400">Chưa có doanh số trong khoảng này.</p>}
          {data.map((item) => (
            <div
              key={item.period}
              className="flex items-center justify-between p-3 border border-gray-700 rounded bg-gray-800/50"
            >
              <span className="font-medium text-white">
                {/* Rows are per day, or per month in the year view */}
                {new Date(item.period).toLocaleDateString("vi-VN", {
                  year: "numeric",
                  month: "long",
                  ...(period !== "year" && { day: "numeric" }),
                })}
              </span>
              <span className="font-bold text-green-400">
                {formatK(item.revenue)}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
