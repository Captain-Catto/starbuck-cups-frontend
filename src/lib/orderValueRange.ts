import { formatK } from "@/lib/revenueFormula";

/** Order values in VND: `from` up to just below `to` (null = no upper end) */
export interface OrderValueRange {
  from: number;
  to: number | null;
}

/** "1.500 – 1.999", "Từ 5.000" (nghìn đ, like the customer pages) */
export const rangeLabel = ({ from, to }: OrderValueRange) =>
  to === null ? `Từ ${formatK(from)}` : `${formatK(from)} – ${formatK(to - 1000)}`;
