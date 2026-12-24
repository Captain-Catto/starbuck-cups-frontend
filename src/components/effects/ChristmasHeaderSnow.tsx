"use client";

import { useChristmasTheme } from "@/hooks/useChristmasTheme";

/**
 * Snow piled along the header's bottom edge during the Christmas theme. Drawn inside the header's empty
 * bottom padding, so it never covers the page below. Wavy top, flat bottom; the drift repeats every 40
 * units, so stretching it keeps the waves even.
 */
export function ChristmasHeaderSnow() {
  const on = useChristmasTheme();
  if (!on) return null;

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 400 10"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-1.5 w-full"
    >
      <path
        d="M0 10H400V7C390 1 380 1 372 6C362 0 350 1 340 6C330 2 320 0 308 6C298 1 288 2 280 7C270 0 258 1 248 6C238 2 228 0 216 6C206 1 196 2 188 7C178 0 166 1 156 6C146 2 136 0 124 6C114 1 104 2 96 7C86 0 74 1 64 6C54 2 44 0 32 6C22 1 12 2 0 7Z"
        fill="#f4f4f5"
      />
    </svg>
  );
}
