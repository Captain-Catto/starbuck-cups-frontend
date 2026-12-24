"use client";

import { useChristmasTheme } from "@/hooks/useChristmasTheme";

// Warm, slightly soft colours so the string glows rather than flashes.
const COLORS = ["#f87171", "#fbbf24", "#4ade80", "#60a5fa", "#f472b6"];
const SEGMENTS = 56; // 44px each: enough for a very wide screen; the row clips the rest

/**
 * A string of Christmas lights hanging just below the header during the Christmas theme: a wire that
 * sags between hooks with a small glass bulb at each dip. The bulbs breathe slowly (opacity only) at
 * staggered times. It takes 16px under the header; the page tops leave room for it. Ignores the pointer.
 */
export function ChristmasLights() {
  const on = useChristmasTheme();
  if (!on) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-full flex h-4 overflow-hidden">
      {Array.from({ length: SEGMENTS }, (_, i) => {
        const color = COLORS[i % COLORS.length];
        const tilt = i % 2 === 0 ? -14 : 14;
        return (
          <svg key={i} viewBox="0 0 56 20" width={44} height={15} className="shrink-0">
            <path d="M0 1Q28 11 56 1" stroke="#52525b" strokeWidth="1.2" fill="none" />
            <g transform={`rotate(${tilt} 28 6)`}>
              <rect x="26.3" y="5.5" width="3.4" height="3" rx="0.6" fill="#71717a" />
              <path
                d="M28 8.2C25.6 8.2 24.8 11 25.3 13.2C25.8 15.6 27 17 28 17C29 17 30.2 15.6 30.7 13.2C31.2 11 30.4 8.2 28 8.2Z"
                fill={color}
                className="xmas-bulb"
                style={{ color, animationDelay: `${((i * 7) % 11) * 0.24}s` }}
              />
              <path
                d="M26.8 10.5C26.4 11.6 26.5 12.8 26.9 13.6"
                stroke="#fff"
                strokeOpacity="0.55"
                strokeWidth="0.8"
                fill="none"
                strokeLinecap="round"
              />
            </g>
          </svg>
        );
      })}
    </div>
  );
}
