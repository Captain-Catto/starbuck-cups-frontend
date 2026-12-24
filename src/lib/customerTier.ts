/**
 * Customer tiers from doanh số (money spent on delivered orders in the chosen year). The thresholds, in
 * VND, are entered by the admin ("Mốc cấp bậc" on the customers page) and stored on the backend.
 * Độ cống hiến is shown alongside but does not decide the tier.
 */
export interface CustomerTier {
  label: string;
  /** Full name shown on hover, e.g. "Very Important Clients" */
  title?: string;
  /** Tailwind classes for the badge */
  className: string;
}

/** Doanh số (VND) each tier starts at */
export interface TierThresholds {
  vip1: number;
  vip2: number;
  vip3: number;
  vvip: number;
  vic: number;
}

export const DEFAULT_TIER_THRESHOLDS: TierThresholds = {
  vip1: 1,
  vip2: 5_000_000,
  vip3: 15_000_000,
  vvip: 30_000_000,
  vic: 60_000_000,
};

/** Highest tier first (the first one a customer reaches is theirs) */
export const TIER_LEVELS: { key: keyof TierThresholds; tier: CustomerTier }[] = [
  {
    key: "vic",
    tier: { label: "VIC", title: "Very Important Clients", className: "bg-fuchsia-900/30 text-fuchsia-200 border-fuchsia-700" },
  },
  { key: "vvip", tier: { label: "VVIP", className: "bg-cyan-900/30 text-cyan-200 border-cyan-700" } },
  { key: "vip3", tier: { label: "VIP3", className: "bg-yellow-900/30 text-yellow-300 border-yellow-700" } },
  { key: "vip2", tier: { label: "VIP2", className: "bg-slate-600/30 text-slate-200 border-slate-500" } },
  { key: "vip1", tier: { label: "VIP1", className: "bg-orange-900/30 text-orange-300 border-orange-800" } },
];

const NEW_CUSTOMER: CustomerTier = { label: "Mới", className: "bg-gray-700/40 text-gray-300 border-gray-600" };

export function customerTier(totalSpent: number | undefined | null, thresholds: TierThresholds): CustomerTier {
  const spent = Number(totalSpent) || 0;
  return TIER_LEVELS.find((l) => spent > 0 && spent >= thresholds[l.key])?.tier ?? NEW_CUSTOMER;
}


/**
 * Gift rate by tier: VIP1 and VIP2 get 1.9%, VIP3 and above 2.3%; customers without a tier get none.
 */
export function giftRate(totalSpent: number | undefined | null, thresholds: TierThresholds): number {
  const label = customerTier(totalSpent, thresholds).label;
  if (label === "VIP1" || label === "VIP2") return 0.019;
  if (label === "Mới") return 0;
  return 0.023;
}

/**
 * Gift budget: doanh số × rate × (độ cống hiến / số lượng SP). Products worth fewer điểm (e.g. 0,5) lower the
 * ratio, so the gift follows what the customer actually contributed. 0 without products.
 */
export function giftValue(
  s: { totalSpent?: number | null; contributionPoints?: number | string | null; productCount?: number | null } | null | undefined,
  thresholds: TierThresholds
): number {
  const spent = Number(s?.totalSpent) || 0;
  const count = Number(s?.productCount) || 0;
  if (!spent || !count) return 0;
  const ratio = (Number(s?.contributionPoints) || 0) / count;
  return Math.round(spent * giftRate(spent, thresholds) * ratio);
}

/** "1,9%" / "2,3%" for labels */
export const formatRate = (rate: number) => `${(rate * 100).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%`;

/** Points with at most 3 decimals, Vietnamese style ("2,2", "0,125"). */
export const formatPoints = (points: number | string | undefined | null) =>
  (Math.round((Number(points) || 0) * 1000) / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 3 });

/** The current year in Vietnam time, which the customer numbers default to. */
export const currentVnYear = () => new Date(Date.now() + 7 * 3600_000).getUTCFullYear();

/** Whole Vietnam calendar days between a date and today (0 = today). Null for no date. */
export function vnDaysSince(date: string | Date | null | undefined): number | null {
  if (!date) return null;
  const t = new Date(date).getTime();
  if (Number.isNaN(t)) return null;
  const day = (ms: number) => Math.floor((ms + 7 * 3600_000) / 86_400_000);
  return Math.max(0, day(Date.now()) - day(t));
}

/** "Hôm nay", "Hôm qua", "5 ngày trước", "2 tháng trước", "1 năm trước" (by calendar day, no clock time) */
export function daysAgoLabel(days: number): string {
  if (days === 0) return "Hôm nay";
  if (days === 1) return "Hôm qua";
  if (days < 30) return `${days} ngày trước`;
  if (days < 365) return `${Math.floor(days / 30)} tháng trước`;
  return `${Math.floor(days / 365)} năm trước`;
}

/** Customers whose last order is this many days old or more are flagged as gone quiet (about 3 months). */
export const INACTIVE_DAYS = 90;
