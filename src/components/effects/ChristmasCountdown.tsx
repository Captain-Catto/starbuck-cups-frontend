"use client";

import { useTranslations } from "next-intl";
import { useNow } from "@/hooks/useNow";
import { useChristmasTheme } from "@/hooks/useChristmasTheme";
import { ChristmasTree } from "@/components/ui/ChristmasTree";

const VN_OFFSET_HOURS = 7;
const MAX_DAYS_SHOWN = 31; // a theme left on after the season does not count down a whole year

/**
 * Start of Christmas Eve (24/12, 00:00 Vietnam time) for the given time, and the year to greet when it
 * falls in the New Year period (25/12 to the end of 1/1), otherwise null.
 */
function seasonWindow(time: number) {
  const vn = new Date(time + VN_OFFSET_HOURS * 3600_000);
  const year = vn.getUTCFullYear();
  const eve = Date.UTC(year, 11, 24, -VN_OFFSET_HOURS);
  let newYear: number | null = null;
  if (vn.getUTCMonth() === 11 && vn.getUTCDate() >= 25) newYear = year + 1;
  else if (vn.getUTCMonth() === 0 && vn.getUTCDate() === 1) newYear = year;
  return { eve, newYear };
}

function parts(ms: number) {
  const s = Math.floor(ms / 1000);
  return {
    days: Math.floor(s / 86400),
    hours: Math.floor(s / 3600) % 24,
    minutes: Math.floor(s / 60) % 60,
    seconds: s % 60,
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Countdown to Christmas Eve while the Christmas theme is on. "compact" is the one-line version in the
 * mobile header; "banner" is the strip on the desktop home page. Shows a Christmas greeting on 24/12, a
 * New Year greeting from 25/12 to the end of 1/1, and nothing afterwards.
 */
export function ChristmasCountdown({ variant }: { variant: "compact" | "banner" }) {
  const t = useTranslations("christmas");
  const on = useChristmasTheme();
  const time = useNow();
  if (!on || time === null) return null;

  const { eve, newYear } = seasonWindow(time);

  if (newYear !== null || time >= eve) {
    // The year goes in as text so it is not formatted as "2,027".
    const greeting = newYear !== null ? `🎉 ${t("newYear", { year: String(newYear) })}` : `🎄 ${t("merry")}`;
    return variant === "compact" ? (
      <span className="truncate text-xs font-semibold text-red-300">{greeting}</span>
    ) : (
      <div className="container mx-auto px-6 pt-6">
        <div className="rounded-xl border border-red-900/60 bg-red-950/40 py-4 text-center text-lg font-semibold text-red-200">
          {greeting}
        </div>
      </div>
    );
  }

  const left = parts(eve - time);
  if (left.days > MAX_DAYS_SHOWN) return null;

  if (variant === "compact") {
    // One short line counted in hours ("Noel còn 94 tiếng"), minutes in the last hour.
    const totalHours = left.days * 24 + left.hours;
    const text =
      totalHours > 0 ? t("compactHours", { hours: totalHours }) : t("compactMinutes", { minutes: left.minutes + 1 });
    return (
      <span className="flex min-w-0 items-center gap-1 truncate text-xs font-semibold tabular-nums text-red-200">
        <span aria-hidden="true">🎄</span>
        <span className="truncate">{text}</span>
      </span>
    );
  }

  const units: [number, string][] = [
    [left.days, t("days")],
    [left.hours, t("hours")],
    [left.minutes, t("minutes")],
    [left.seconds, t("seconds")],
  ];
  return (
    <div className="container mx-auto px-6 pt-6">
      <div className="flex items-center justify-center gap-6 rounded-xl border border-red-900/60 bg-red-950/30 px-6 py-4">
        <div className="flex gap-2 tabular-nums">
          {units.map(([value, label]) => (
            <div key={label} className="min-w-14 rounded-lg bg-neutral-900 px-2 py-1.5 text-center">
              <div className="text-xl font-bold text-white">{pad(value)}</div>
              <div className="text-xs text-neutral-400">{label}</div>
            </div>
          ))}
        </div>
        <div>
          <p className="text-lg font-semibold text-red-200">{t("until")}</p>
          <p className="text-sm text-neutral-400">{t("orderEarly")}</p>
        </div>
        {/* As tall as the strip: the negative margin cancels the strip's vertical padding. */}
        <ChristmasTree className="-my-3 h-[5.5rem] w-auto shrink-0" />
      </div>
    </div>
  );
}
