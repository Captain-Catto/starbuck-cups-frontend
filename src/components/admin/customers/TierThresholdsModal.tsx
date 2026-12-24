"use client";

import { useState } from "react";
import { toast } from "sonner";
import { TIER_LEVELS, type TierThresholds } from "@/lib/customerTier";

interface Props {
  thresholds: TierThresholds;
  onSave: (next: TierThresholds) => Promise<void>;
  onClose: () => void;
}

/** Typed text (nghìn đồng, like the rest of the customer pages) to VND */
const toVnd = (text: string) => Math.max(0, Math.round((Number(text.replace(/\s+/g, "").replace(/,/g, ".")) || 0) * 1000));
const toText = (vnd: number) => String(Math.round((vnd / 1000) * 100) / 100);

/** Enter how much doanh số each customer tier needs, in nghìn đồng (stored in VND). */
export function TierThresholdsModal({ thresholds, onSave, onClose }: Props) {
  // What is typed in each box, in nghìn đ; kept as text so a leading 0 or a half-typed number is not reformatted
  const [text, setText] = useState<Record<keyof TierThresholds, string>>(
    () => Object.fromEntries(Object.entries(thresholds).map(([k, v]) => [k, toText(v)])) as Record<keyof TierThresholds, string>
  );
  const draft = Object.fromEntries(Object.entries(text).map(([k, v]) => [k, toVnd(v)])) as unknown as TierThresholds;
  const [saving, setSaving] = useState(false);

  const levels = TIER_LEVELS.toReversed(); // VIP1 → VIC
  const ascending = levels.every((l, i) => i === 0 || draft[levels[i - 1].key] <= draft[l.key]);

  const submit = async () => {
    if (!ascending) return;
    setSaving(true);
    try {
      await onSave(draft);
      toast.success("Đã lưu mốc cấp bậc");
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Không lưu được mốc cấp bậc");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-sm rounded-lg border border-gray-700 bg-gray-800 p-5">
        <h2 className="text-lg font-semibold text-white">Mốc cấp bậc</h2>
        <p className="mt-1 text-sm text-gray-400">
          Doanh số tối thiểu cho mỗi cấp, tính theo <b>nghìn đồng</b> (năm đã chọn, đơn đã giao). Chưa đạt mốc VIP1 là
          khách &quot;Mới&quot;.
        </p>
        <div className="mt-4 space-y-3">
          {levels.map(({ key, tier }) => (
            <label key={key} className="flex items-center justify-between gap-3">
              <span
                className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${tier.className}`}
                title={tier.title}
              >
                {tier.label}
              </span>
              <span className="flex flex-col items-end gap-0.5">
                <span className="flex items-center gap-2 text-sm text-gray-300">
                  từ
                  <input
                    type="text"
                    inputMode="decimal"
                    value={text[key]}
                    onChange={(e) => setText({ ...text, [key]: e.target.value.replace(/[^\d.,]/g, "") })}
                    className="w-28 rounded-md border border-gray-600 bg-gray-700 px-2 py-1.5 text-right text-white"
                    aria-label={`Mốc ${tier.label} (nghìn đồng)`}
                  />
                </span>
              </span>
            </label>
          ))}
        </div>
        {!ascending && <p className="mt-3 text-sm text-red-400">Mốc phải tăng dần: VIP1 ≤ VIP2 ≤ VIP3 ≤ VVIP ≤ VIC.</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-gray-700 px-4 py-2 text-sm text-gray-200 hover:bg-gray-600"
          >
            Huỷ
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={saving || !ascending}
            className="rounded-lg bg-green-700 px-4 py-2 text-sm font-medium text-white hover:bg-green-600 disabled:opacity-50"
          >
            {saving ? "Đang lưu…" : "Lưu"}
          </button>
        </div>
      </div>
    </div>
  );
}
