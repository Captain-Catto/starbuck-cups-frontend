"use client";

import { useTranslations } from "next-intl";
import { useNow } from "@/hooks/useNow";
import { useTetTheme } from "@/hooks/useTetTheme";
import { tetPeriod } from "@/lib/tetDates";
import { BlossomBranch } from "./Blossom";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Countdown to the first day of Tết (mùng 1, 00:00 Vietnam time) while the Tết theme is on, then a
 * greeting to the end of mùng 7. "compact" is the line in the mobile header, "banner" the strip on the
 * desktop home page.
 */
export function TetCountdown({ variant }: { variant: "compact" | "banner" }) {
  const t = useTranslations("tet");
  const on = useTetTheme();
  const time = useNow();
  if (!on || time === null) return null;

  const period = tetPeriod(time);
  if (!period) return null;

  if (period.started) {
    // The year goes in as text so it is not formatted as "2,027".
    const greeting = `🧧 ${t("greeting", { year: String(period.year) })}`;
    return variant === "compact" ? (
      <span className="truncate text-xs font-semibold text-yellow-300">{greeting}</span>
    ) : (
      <div className="container mx-auto px-6 pt-6">
        <div className="rounded-xl border border-yellow-600/50 bg-red-900/50 py-4 text-center text-lg font-semibold text-yellow-200">
          {greeting}
        </div>
      </div>
    );
  }

  const s = Math.floor(period.left / 1000);
  const days = Math.floor(s / 86400);
  const hours = Math.floor(s / 3600) % 24;
  const minutes = Math.floor(s / 60) % 60;

  if (variant === "compact") {
    // One short line: days, then hours on the last day, then minutes in the last hour.
    const text =
      days > 0
        ? t("compactDays", { days })
        : hours > 0
          ? t("compactHours", { hours })
          : t("compactMinutes", { minutes: minutes + 1 });
    return (
      <span className="flex min-w-0 items-center gap-1 truncate text-xs font-semibold tabular-nums text-yellow-200">
        <span aria-hidden="true">🧧</span>
        <span className="truncate">{text}</span>
      </span>
    );
  }

  const units: [number, string][] = [
    [days, t("days")],
    [hours, t("hours")],
    [minutes, t("minutes")],
    [s % 60, t("seconds")],
  ];
  return (
    <div className="container mx-auto px-6 pt-6">
      <div className="flex items-center justify-center gap-6 rounded-xl border border-yellow-600/50 bg-red-950/50 px-6 py-4">
        <div className="flex gap-2 tabular-nums">
          {units.map(([value, label]) => (
            <div key={label} className="min-w-14 rounded-lg bg-red-900/70 px-2 py-1.5 text-center">
              <div className="text-xl font-bold text-yellow-200">{pad(value)}</div>
              <div className="text-xs text-red-200">{label}</div>
            </div>
          ))}
        </div>
        <div>
          <p className="text-lg font-semibold text-yellow-200">{t("until", { year: String(period.year) })}</p>
          <p className="text-sm text-neutral-300">{t("orderEarly")}</p>
        </div>
        {/* As tall as the strip: the negative margin cancels the strip's vertical padding. */}
        <BlossomBranch className="-my-3 h-[5.5rem] w-auto shrink-0" />
      </div>
    </div>
  );
}
