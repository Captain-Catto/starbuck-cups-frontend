import type { EffectType } from "@/store/effectSettingsSlice";

/** "default" is the plain shop UI; the others add seasonal decorations on top of it. */
export type SeasonTheme = "default" | "christmas" | "tet";

export const SEASON_THEMES: {
  key: SeasonTheme;
  label: string;
  description: string;
  /** Moving effects switched on when the admin picks the theme (each can still be toggled afterwards) */
  effects: EffectType[];
}[] = [
  { key: "default", label: "Mặc định", description: "Giao diện gốc, không trang trí", effects: [] },
  {
    key: "christmas",
    label: "Giáng Sinh",
    description: "Dây đèn, mũ Noel, làng tuyết, đếm ngược Noel, chúc năm mới",
    effects: ["snow", "santa"],
  },
  {
    key: "tet",
    label: "Tết",
    description: "Đèn lồng, hoa mai, làng quê có cây nêu, đếm ngược Tết, lì xì và cừu rơi",
    effects: ["redEnvelope", "sheep"],
  },
];

export function isSeasonTheme(value: unknown): value is SeasonTheme {
  return SEASON_THEMES.some((t) => t.key === value);
}

export function themeEffects(theme: SeasonTheme): EffectType[] {
  return SEASON_THEMES.find((t) => t.key === theme)?.effects ?? [];
}

/**
 * Theme chosen by the admin. Settings saved before themes existed have none: there the Christmas
 * decorations followed the snow and Santa effects, so keep doing that.
 */
export function resolveTheme(settings: { theme?: unknown; activeEffects?: EffectType[] }): SeasonTheme {
  if (isSeasonTheme(settings.theme)) return settings.theme;
  return settings.activeEffects?.some((e) => e === "snow" || e === "santa") ? "christmas" : "default";
}
