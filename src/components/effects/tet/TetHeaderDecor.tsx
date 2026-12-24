"use client";

import { useTetTheme } from "@/hooks/useTetTheme";
import { Blossom } from "./Blossom";

const SEGMENTS = 56; // 44px each: enough for a very wide screen; the row clips the rest

/**
 * Tết trim for the header: a thin gold line along its bottom edge and, just below, a cord with small
 * red lanterns and apricot blossoms in turn. Like the Christmas lights it takes 16px under the header,
 * which the page tops leave free. Ignores the pointer.
 */
export function TetHeaderDecor() {
  const on = useTetTheme();
  if (!on) return null;

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r from-red-700 via-yellow-400 to-red-700"
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-full flex h-4 overflow-hidden">
        {Array.from({ length: SEGMENTS }, (_, i) => (
          <svg key={i} viewBox="0 0 44 16" width={44} height={16} className="shrink-0">
            <path d="M0 0.8Q22 5 44 0.8" stroke="#ca8a04" strokeWidth="0.9" fill="none" />
            {i % 2 === 0 ? (
              <g className="tet-lantern" style={{ animationDelay: `${((i * 7) % 11) * 0.27}s` }}>
                <rect x="20" y="2.6" width="4" height="1.5" rx="0.4" fill="#facc15" />
                <ellipse cx="22" cy="7.6" rx="5.4" ry="3.9" fill="#dc2626" />
                <ellipse cx="22" cy="7.6" rx="2.3" ry="3.9" fill="#f87171" />
                <rect x="20" y="11" width="4" height="1.3" rx="0.4" fill="#facc15" />
                <path d="M21 12.3V15.4M22 12.3V16M23 12.3V15.4" stroke="#facc15" strokeWidth="0.6" />
              </g>
            ) : (
              <Blossom x={22} y={6.4} r={4.6} fill={i % 4 === 1 ? "#facc15" : "#f9a8d4"} />
            )}
          </svg>
        ))}
      </div>
    </>
  );
}
