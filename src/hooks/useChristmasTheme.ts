import { useSeasonTheme } from "@/hooks/useSeasonTheme";

/** True while the Christmas decorations should show (Admin → Cài đặt → Giao diện theo mùa). */
export function useChristmasTheme(): boolean {
  return useSeasonTheme() === "christmas";
}
