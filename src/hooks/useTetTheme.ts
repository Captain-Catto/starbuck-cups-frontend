import { useSeasonTheme } from "@/hooks/useSeasonTheme";

/** True while the Tết decorations should show (Admin → Cài đặt → Giao diện theo mùa). */
export function useTetTheme(): boolean {
  return useSeasonTheme() === "tet";
}
