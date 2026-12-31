"use client";

import { useEffect, useRef, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";

type View = "days" | "months" | "years";

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const YEARS_PER_PAGE = 12;

const pad = (n: number) => String(n).padStart(2, "0");
/** Today in Vietnam as "YYYY-MM-DD" */
const vnToday = () => new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
const formatDay = (day: string) => day.split("-").reverse().join("/");

/** Keeps the calendar inside the screen when its button is near the right edge */
const keepOnScreen = (panel: HTMLDivElement | null) => {
  if (!panel) return;
  const over = panel.getBoundingClientRect().right - (document.documentElement.clientWidth - 8);
  if (over > 0) panel.style.left = `${-over}px`;
};

/**
 * Date box with its own calendar. Pressing the title goes back from days to months, then to years; picking a year
 * or a month goes forward again. Days are "YYYY-MM-DD"; "" when none.
 */
export function DatePicker({
  value,
  onChange,
  label,
  min,
  max,
  openAt,
  disabled,
  title,
  className = "",
}: {
  value: string;
  onChange: (day: string) => void;
  /** Accessible name, e.g. "Từ ngày" */
  label: string;
  min: string;
  max: string;
  /** The day whose month opens first when there is no value; today by default */
  openAt?: string;
  disabled?: boolean;
  title?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>("days");
  const [year, setYear] = useState(0);
  /** 1–12 */
  const [month, setMonth] = useState(1);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = () => {
    if (!open) {
      const [y, m] = (value || openAt || vnToday()).split("-").map(Number);
      setYear(y);
      setMonth(m);
      setView("days");
    }
    setOpen(!open);
  };

  const pick = (day: string) => {
    onChange(day);
    setOpen(false);
    buttonRef.current?.focus();
  };

  const minYear = Number(min.slice(0, 4));
  const maxYear = Number(max.slice(0, 4));
  const minMonth = min.slice(0, 7);
  const maxMonth = max.slice(0, 7);
  const shown = `${year}-${pad(month)}`;
  // Pages of years are counted back from the last one that can be picked
  const lastYear = maxYear - Math.floor((maxYear - year) / YEARS_PER_PAGE) * YEARS_PER_PAGE;
  const years = Array.from({ length: YEARS_PER_PAGE }, (_, i) => lastYear - YEARS_PER_PAGE + 1 + i);

  const step = (by: 1 | -1) => {
    if (view === "years") return setYear(year + by * YEARS_PER_PAGE);
    if (view === "months") return setYear(year + by);
    const next = new Date(Date.UTC(year, month - 1 + by, 1));
    setYear(next.getUTCFullYear());
    setMonth(next.getUTCMonth() + 1);
  };
  const canStep = {
    days: [shown > minMonth, shown < maxMonth],
    months: [year > minYear, year < maxYear],
    years: [years[0] > minYear, lastYear < maxYear],
  }[view];

  // Weeks start on Monday
  const blanks = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const today = vnToday();

  const cell = (selected: boolean, current: boolean) =>
    `rounded-md text-sm tabular-nums disabled:cursor-not-allowed disabled:text-gray-600 ${
      selected
        ? "bg-green-700 font-semibold text-white"
        : `text-gray-200 enabled:hover:bg-gray-700 ${current ? "ring-1 ring-inset ring-gray-500" : ""}`
    }`;
  const arrow = "rounded-md p-2 text-gray-300 enabled:hover:bg-gray-700 disabled:text-gray-600";
  const heading = { days: `Tháng ${month}, ${year}`, months: `Năm ${year}`, years: `${years[0]} – ${lastYear}` }[view];

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        disabled={disabled}
        title={title}
        aria-label={`${label}: ${value ? formatDay(value) : "chưa chọn"}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`flex items-center gap-2 whitespace-nowrap tabular-nums ${className}`}
      >
        {value ? formatDay(value) : "Chọn ngày"}
        <Calendar className="size-4 shrink-0" aria-hidden />
      </button>

      {open && (
        <div
          ref={keepOnScreen}
          role="dialog"
          aria-label={label}
          className="absolute left-0 top-full z-30 mt-2 w-72 rounded-lg border border-gray-600 bg-gray-800 p-3 shadow-xl"
        >
          <div className="mb-2 flex items-center justify-between">
            <button type="button" onClick={() => step(-1)} disabled={!canStep[0]} aria-label="Lùi" className={arrow}>
              <ChevronLeft className="size-4" />
            </button>
            {view === "years" ? (
              <span className="px-3 py-1.5 text-sm font-semibold text-white">{heading}</span>
            ) : (
              <button
                type="button"
                onClick={() => setView(view === "days" ? "months" : "years")}
                title={view === "days" ? "Về chọn tháng" : "Về chọn năm"}
                className="flex items-center gap-1 rounded-md px-3 py-1.5 text-sm font-semibold text-white underline decoration-dotted underline-offset-4 hover:bg-gray-700"
              >
                {heading}
              </button>
            )}
            <button type="button" onClick={() => step(1)} disabled={!canStep[1]} aria-label="Tới" className={arrow}>
              <ChevronRight className="size-4" />
            </button>
          </div>

          {view === "days" && (
            <div className="grid grid-cols-7 gap-1 text-center">
              {WEEKDAYS.map((name) => (
                <span key={name} className="py-1 text-xs text-gray-400">
                  {name}
                </span>
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => {
                const day = `${shown}-${pad(i + 1)}`;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => pick(day)}
                    disabled={day < min || day > max}
                    aria-label={formatDay(day)}
                    aria-pressed={day === value}
                    style={i === 0 ? { gridColumnStart: blanks + 1 } : undefined}
                    className={`h-8 ${cell(day === value, day === today)}`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
          )}

          {view === "months" && (
            <div className="grid grid-cols-3 gap-2">
              {Array.from({ length: 12 }, (_, i) => {
                const key = `${year}-${pad(i + 1)}`;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setMonth(i + 1);
                      setView("days");
                    }}
                    disabled={key < minMonth || key > maxMonth}
                    className={`h-11 ${cell(key === value.slice(0, 7), key === today.slice(0, 7))}`}
                  >
                    Tháng {i + 1}
                  </button>
                );
              })}
            </div>
          )}

          {view === "years" && (
            <div className="grid grid-cols-3 gap-2">
              {years.map((y) => (
                <button
                  key={y}
                  type="button"
                  onClick={() => {
                    setYear(y);
                    setView("months");
                  }}
                  disabled={y < minYear || y > maxYear}
                  className={`h-11 ${cell(String(y) === value.slice(0, 4), String(y) === today.slice(0, 4))}`}
                >
                  {y}
                </button>
              ))}
            </div>
          )}

          {value && (
            <div className="mt-2 border-t border-gray-700 pt-2 text-right">
              <button type="button" onClick={() => pick("")} className="rounded-md px-3 py-1.5 text-sm text-gray-300 hover:bg-gray-700">
                Xoá ngày
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
