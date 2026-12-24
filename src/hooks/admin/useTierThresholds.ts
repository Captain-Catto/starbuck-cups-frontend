"use client";

import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import type { RootState } from "@/store";
import { getAdminAuthHeaders } from "@/lib/admin-token";
import { DEFAULT_TIER_THRESHOLDS, type TierThresholds } from "@/lib/customerTier";

/** The admin-entered doanh số thresholds (VND) for customer tiers, with a save function. */
export function useTierThresholds() {
  const hasToken = useSelector((state: RootState) => Boolean(state.auth.token));
  const [thresholds, setThresholds] = useState<TierThresholds>(DEFAULT_TIER_THRESHOLDS);

  useEffect(() => {
    if (!hasToken) return;
    let cancelled = false;
    fetch("/api/admin/customers/tier-thresholds", { headers: getAdminAuthHeaders() })
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled && data?.success && data.data) setThresholds({ ...DEFAULT_TIER_THRESHOLDS, ...data.data });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [hasToken]);

  const save = useCallback(async (next: TierThresholds) => {
    const response = await fetch("/api/admin/customers/tier-thresholds", {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...getAdminAuthHeaders() },
      body: JSON.stringify(next),
    });
    const data = await response.json();
    if (!response.ok || !data?.success) throw new Error(data?.message || "Không lưu được mốc cấp bậc");
    setThresholds({ ...DEFAULT_TIER_THRESHOLDS, ...data.data });
  }, []);

  return { thresholds, save };
}
