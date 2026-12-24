/**
 * Doanh số typed the way it is in the shop's spreadsheet: amounts in nghìn đồng joined by + and -,
 * e.g. "1310-25+1270+900". The subtracted parts are what the shop gave off (giảm giá / hỗ trợ khách).
 */
export interface ParsedRevenue {
  /** Total in VND, or null when the text is not a valid formula */
  total: number | null;
  /** Sum of the subtracted parts, in VND */
  discount: number;
}

const UNIT = 1000; // the formula is in nghìn đồng

export function parseRevenueFormula(text: string): ParsedRevenue {
  const cleaned = text.replace(/\s+/g, "").replace(/,/g, ".");
  if (!cleaned) return { total: 0, discount: 0 };
  if (!/^[+-]?\d+(\.\d+)?([+-]\d+(\.\d+)?)*$/.test(cleaned)) return { total: null, discount: 0 };

  let total = 0;
  let discount = 0;
  for (const [, sign, num] of cleaned.matchAll(/([+-]?)(\d+(?:\.\d+)?)/g)) {
    const value = Number(num) * UNIT;
    if (sign === "-") {
      total -= value;
      discount += value;
    } else {
      total += value;
    }
  }
  return { total: Math.round(total), discount: Math.round(discount) };
}

/** True when the box holds a single number rather than a sum */
export const isPlainAmount = (text: string) => /^\s*\d+([.,]\d+)?\s*$/.test(text);

/** A VND amount written in nghìn đồng for the formula box ("1310" for 1.310.000đ). */
export const toThousands = (vnd: number) => String(Math.round(((Number(vnd) || 0) / UNIT) * 100) / 100);

const thousands = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 });
/** A VND amount shown in nghìn đồng like the spreadsheet: 1.285.000 → "1.285". */
export const formatK = (vnd: number | string | null | undefined) => thousands.format((Number(vnd) || 0) / UNIT);
