"use client";

const FLAKES = 10;

/**
 * A handful of snowflakes that fly out from the middle of the parent (which must be `relative`) and
 * fade. Remount it with a new `key` to play it again. Purely decorative.
 */
export function SnowBurst() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
      {Array.from({ length: FLAKES }, (_, i) => {
        const angle = (i / FLAKES) * Math.PI * 2;
        const distance = 60 + (i % 3) * 14;
        return (
          <span
            key={i}
            className="xmas-burst absolute left-1/2 top-1/2 text-sm leading-none text-white"
            style={
              {
                "--dx": `${Math.round(Math.cos(angle) * distance)}px`,
                "--dy": `${Math.round(Math.sin(angle) * distance * 0.6)}px`,
              } as React.CSSProperties
            }
          >
            ❄
          </span>
        );
      })}
    </span>
  );
}
