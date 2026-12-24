import { useAppSelector } from "@/store/hooks";
import { resolveTheme, type SeasonTheme } from "@/lib/seasonTheme";

/**
 * The seasonal theme on show: the one picked in Admin → Cài đặt while the effects switch is on, or the
 * one this visitor is previewing (?theme=tet, see EffectManager).
 */
export function useSeasonTheme(): SeasonTheme {
  return useAppSelector(({ effectSettings: s }) => s.previewTheme ?? (s.enabled ? resolveTheme(s) : "default"));
}
