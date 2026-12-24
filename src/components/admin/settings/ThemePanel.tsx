"use client";

import { SEASON_THEMES, type SeasonTheme } from "@/lib/seasonTheme";

const ICONS: Record<SeasonTheme, string> = { default: "⚪", christmas: "🎄", tet: "🧧" };

/** Seasonal theme picker. Choosing one also switches its moving effects on; nothing is live until saved. */
export function ThemePanel({ theme, onSelect }: { theme: SeasonTheme; onSelect: (theme: SeasonTheme) => void }) {
  return (
    <fieldset className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
      <legend className="sr-only">Giao diện theo mùa</legend>
      <h2 className="text-lg font-semibold text-gray-900">Giao diện theo mùa</h2>
      <p className="text-sm text-gray-500 mt-1 mb-4">
        Chọn xong bấm &quot;Lưu thay đổi&quot; để áp dụng cho khách. Bấm &quot;Xem thử&quot; để xem trước, chỉ mình bạn thấy.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {SEASON_THEMES.map(({ key, label, description }) => (
          <div
            key={key}
            className={`flex flex-col rounded-lg border-2 p-4 transition-colors ${
              theme === key ? "border-green-600 bg-green-50" : "border-gray-200 hover:border-gray-300"
            }`}
          >
            <label className="flex-1 cursor-pointer">
              <span className="flex items-center gap-2 font-semibold text-gray-900">
                <input
                  type="radio"
                  name="season-theme"
                  className="accent-green-600 size-4"
                  checked={theme === key}
                  onChange={() => onSelect(key)}
                />
                <span aria-hidden="true">{ICONS[key]}</span>
                {label}
              </span>
              <span className="mt-2 block text-sm text-gray-500">{description}</span>
            </label>
            <a
              href={`/?theme=${key}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 text-sm font-medium text-green-700 hover:underline"
            >
              Xem thử
            </a>
          </div>
        ))}
      </div>
    </fieldset>
  );
}
