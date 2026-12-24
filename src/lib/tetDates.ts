const VN_OFFSET_HOURS = 7;
const DAY = 86400_000;
const GREETING_DAYS = 7; // mùng 1 to the end of mùng 7
const MAX_DAYS_SHOWN = 60; // a theme left on after the season does not count down a whole year

// Mùng 1 Tết in the Vietnamese calendar as [year, month, day]. Add later years here; without a date the
// decorations still show, only the countdown and greeting stay hidden.
const TET_DATES: [number, number, number][] = [
  [2027, 2, 6], // Đinh Mùi
  [2028, 1, 26], // Mậu Thân
  [2029, 2, 13], // Kỷ Dậu
  [2030, 2, 2], // Canh Tuất (a day before the Chinese calendar)
];

/** The Tết being counted down to or celebrated at the given time (ms), or null outside the season. */
export function tetPeriod(time: number): { year: number; started: boolean; left: number } | null {
  for (const [year, month, day] of TET_DATES) {
    const start = Date.UTC(year, month - 1, day, -VN_OFFSET_HOURS);
    if (time >= start + GREETING_DAYS * DAY) continue;
    const left = start - time;
    if (left > MAX_DAYS_SHOWN * DAY) return null;
    return { year, started: left <= 0, left: Math.max(0, left) };
  }
  return null;
}
