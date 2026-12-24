/** Customer birthdays, typed as "dd/mm" or "dd/mm/yyyy" (the year is optional). */

export interface Birthday {
  birthDay: number | null;
  birthMonth: number | null;
  birthYear: number | null;
}

const EMPTY: Birthday = { birthDay: null, birthMonth: null, birthYear: null };

/** null when the text is not a date; all nulls for an empty box (clears the birthday) */
export function parseBirthday(text: string): Birthday | null {
  const t = text.trim();
  if (!t) return EMPTY;
  const m = t.match(/^(\d{1,2})[/.\-\s](\d{1,2})(?:[/.\-\s](\d{2}|\d{4}))?$/);
  if (!m) return null;
  const day = Number(m[1]);
  const month = Number(m[2]);
  let year = m[3] ? Number(m[3]) : null;
  if (year != null && year < 100) year += year > 30 ? 1900 : 2000;
  const lastDay = new Date(Date.UTC(year ?? 2000, month, 0)).getUTCDate(); // 2000 is a leap year, so 29/02 is fine
  if (month < 1 || month > 12 || day < 1 || day > lastDay) return null;
  if (year != null && (year < 1900 || year > new Date().getFullYear())) return null;
  return { birthDay: day, birthMonth: month, birthYear: year };
}

/** "27/09" or "27/09/1995"; empty when no birthday */
export function formatBirthday(b: Partial<Birthday> | null | undefined): string {
  if (!b?.birthDay || !b.birthMonth) return "";
  const dm = `${String(b.birthDay).padStart(2, "0")}/${String(b.birthMonth).padStart(2, "0")}`;
  return b.birthYear ? `${dm}/${b.birthYear}` : dm;
}

/** Days from today (Vietnam) to the next birthday; null when none is set */
export function daysToBirthday(b: Partial<Birthday> | null | undefined): number | null {
  if (!b?.birthDay || !b.birthMonth) return null;
  const now = new Date(Date.now() + 7 * 3600_000);
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const at = (year: number) => {
    const last = new Date(Date.UTC(year, b.birthMonth!, 0)).getUTCDate();
    return Date.UTC(year, b.birthMonth! - 1, Math.min(b.birthDay!, last));
  };
  let next = at(now.getUTCFullYear());
  if (next < today) next = at(now.getUTCFullYear() + 1);
  return Math.round((next - today) / 86_400_000);
}

/** Age the customer turns this year (Vietnam time); null without a birth year */
export function ageThisYear(b: Partial<Birthday> | null | undefined): number | null {
  if (!b?.birthYear) return null;
  return new Date(Date.now() + 7 * 3600_000).getUTCFullYear() - b.birthYear;
}
