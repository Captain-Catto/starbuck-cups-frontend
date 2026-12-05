"use client";

import { DEFAULT_SANTA_SETTINGS, type EffectType, type SantaSettings } from "@/store/effectSettingsSlice";

interface SantaSettingsPanelProps {
  enabled: boolean;
  activeEffects: string[];
  santaSettings?: SantaSettings;
  toggleEffect: (effect: EffectType) => void;
  updateSanta: (key: keyof SantaSettings, value: number) => void;
}

const SLIDERS: Array<{
  key: keyof SantaSettings;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
}> = [
  { key: "interval", label: "Bay lại sau", unit: "giây", min: 15, max: 300, step: 5 },
  { key: "duration", label: "Thời gian bay qua màn hình", unit: "giây", min: 4, max: 20, step: 1 },
  { key: "size", label: "Kích thước", unit: "×", min: 0.5, max: 1.5, step: 0.1 },
  { key: "altitude", label: "Độ cao (cách mép trên màn hình)", unit: "%", min: 5, max: 70, step: 1 },
];

export function SantaSettingsPanel({
  enabled,
  activeEffects,
  santaSettings,
  toggleEffect,
  updateSanta,
}: SantaSettingsPanelProps) {
  const values = { ...DEFAULT_SANTA_SETTINGS, ...santaSettings };

  return (
    <div
      className={`bg-white p-6 rounded-xl shadow-sm border border-gray-100 transition-opacity duration-300 ${
        enabled ? "opacity-100" : "opacity-50 pointer-events-none"
      }`}
    >
      <div className="flex justify-between items-center mb-2 pb-4 border-b border-gray-100">
        <h2 className="text-xl font-bold flex items-center gap-2 text-red-700">
          🎅 Ông già Noel bay ngang
        </h2>
        <input
          aria-label="Bật hiệu ứng ông già Noel"
          type="checkbox"
          className="accent-red-600 size-5 cursor-pointer"
          checked={activeEffects.includes("santa")}
          onChange={() => toggleEffect("santa")}
        />
      </div>
      <p className="text-sm text-gray-500 mb-6">
        Xe trượt do hai tuần lộc kéo (con dẫn đầu mũi đỏ) bay từ mép trái sang mép phải. Không hiện
        trên trang admin và với khách bật &quot;giảm chuyển động&quot;.
      </p>

      <div className="space-y-6">
        {SLIDERS.map(({ key, label, unit, min, max, step }) => (
          <div className="space-y-2" key={key}>
            <label
              className="flex justify-between text-sm font-medium text-gray-700"
              htmlFor={`santa-${key}`}
            >
              <span>{label}</span>
              <span className="text-gray-500 font-mono">
                {step < 1 ? values[key].toFixed(1) : values[key]} {unit}
              </span>
            </label>
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={values[key]}
              onChange={(e) => updateSanta(key, Number(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-red-600"
              id={`santa-${key}`}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
