"use client";

/**
 * "Tên tiếng Anh" / "Tên tiếng Trung" inputs for colours, capacities and categories. Optional: left empty, the
 * English/Chinese site shows the Vietnamese name.
 */
export interface TranslatedNames {
  nameEn: string;
  nameZh: string;
}

export function TranslatedNameFields<T extends TranslatedNames>({
  value,
  onChange,
  idPrefix,
}: {
  value: T;
  onChange: (next: T) => void;
  idPrefix: string;
}) {
  const input =
    "w-full px-3 py-2 border border-gray-600 rounded-lg focus:ring-2 focus:ring-gray-500 bg-gray-700 text-white placeholder-gray-400";
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div>
        <label className="block text-sm font-medium text-white mb-1" htmlFor={`${idPrefix}-name-en`}>
          Tên tiếng Anh <span className="text-gray-400 font-normal">(EN)</span>
        </label>
        <input
          id={`${idPrefix}-name-en`}
          type="text"
          maxLength={255}
          value={value.nameEn}
          onChange={(e) => onChange({ ...value, nameEn: e.target.value })}
          placeholder="Để trống = dùng tên tiếng Việt"
          className={input}
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-white mb-1" htmlFor={`${idPrefix}-name-zh`}>
          Tên tiếng Trung <span className="text-gray-400 font-normal">(ZH)</span>
        </label>
        <input
          id={`${idPrefix}-name-zh`}
          type="text"
          maxLength={255}
          value={value.nameZh}
          onChange={(e) => onChange({ ...value, nameZh: e.target.value })}
          placeholder="Để trống = dùng tên tiếng Việt"
          className={input}
        />
      </div>
    </div>
  );
}
