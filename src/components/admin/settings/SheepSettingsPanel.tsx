"use client";

import type { EffectType } from "@/store/effectSettingsSlice";

export function SheepSettingsPanel({
  enabled,
  activeEffects,
  toggleEffect,
}: {
  enabled: boolean;
  activeEffects: string[];
  toggleEffect: (effect: EffectType) => void;
}) {
  return (
    <div
      className={`bg-white p-6 rounded-xl shadow-sm border border-gray-100 transition-opacity duration-300 ${
        enabled ? "opacity-100" : "opacity-50 pointer-events-none"
      }`}
    >
      <div className="flex justify-between items-center mb-2 pb-4 border-b border-gray-100">
        <h2 className="text-xl font-bold flex items-center gap-2 text-red-700">🐑 Cừu rơi</h2>
        <input
          aria-label="Bật hiệu ứng cừu rơi"
          type="checkbox"
          className="accent-red-600 size-5 cursor-pointer"
          checked={activeEffects.includes("sheep")}
          onChange={() => toggleEffect("sheep")}
        />
      </div>
      <p className="text-sm text-gray-500">
        Cừu mặc áo dài đỏ rơi từ trên xuống, đi cùng giao diện Tết. Không hiện ở trang sản phẩm, trang admin và với
        khách bật &quot;giảm chuyển động&quot;.
      </p>
    </div>
  );
}
