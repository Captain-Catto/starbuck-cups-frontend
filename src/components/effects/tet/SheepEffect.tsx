"use client";

import type { CSSProperties } from "react";

/**
 * Little sheep (the animal of 2027) in red áo dài, drifting down the screen like the red envelopes.
 * Five small pictures moved with CSS transforms only, so there is no per-frame JavaScript. Fewer on phones, and
 * none for visitors who asked their OS to reduce motion.
 */

const CSS = `
.shp{position:absolute;top:0;width:var(--w);margin-left:calc(var(--w) / -2);will-change:transform;transform:translateY(-115%);animation:shp-fall var(--fall) linear var(--wait) infinite}
.shp img{display:block;width:100%;height:auto;animation:shp-sway var(--sway) ease-in-out infinite alternate}
@keyframes shp-fall{from{transform:translateY(-115%)}to{transform:translateY(calc(100vh + 15%))}}
@keyframes shp-sway{from{transform:translateX(-20px) rotate(-12deg)}to{transform:translateX(20px) rotate(12deg)}}
@media (min-width:1024px){.shp{width:calc(var(--w) * 1.5)}}
@media (max-width:639px){.shp.wide{display:none}}
@media (prefers-reduced-motion:reduce){.shp{display:none}}
`;

/** The poses in public/images/tet-sheep-*.webp, all 340px high, with their widths */
const POSES = { cup: 190, wave: 191, gift: 191, sip: 187, jump: 224 };

// Pose, left (%), width (px, 1.5 times that on desktop), seconds to fall, seconds before the first fall, seconds per sway
const FLOCK: [keyof typeof POSES, number, number, number, number, number][] = [
  ["cup", 12, 28, 13, 0, 2.6],
  ["wave", 64, 24, 16, 1.5, 3.1],
  ["jump", 38, 31, 14, 4, 2.9],
  ["gift", 82, 27, 12, 6, 2.4],
  ["sip", 22, 22, 17, 8, 3.3],
  // Wider screens only
  ["jump", 51, 26, 15, 2.5, 2.7],
  ["cup", 92, 29, 14, 3.5, 3],
  ["gift", 30, 24, 13, 10, 2.5],
  ["wave", 73, 30, 17, 11, 3.2],
];
const ON_PHONES = 5;

export default function SheepEffect() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden">
      <style>{CSS}</style>
      {FLOCK.map(([pose, left, width, fall, wait, sway], i) => (
        <div
          key={left}
          className={i < ON_PHONES ? "shp" : "shp wide"}
          style={
            {
              left: `${left}%`,
              "--w": `${width}px`,
              "--fall": `${fall}s`,
              "--wait": `${wait}s`,
              "--sway": `${sway}s`,
            } as CSSProperties
          }
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- already small and cached; the image route would only add a request */}
          <img src={`/images/tet-sheep-${pose}.webp`} alt="" width={POSES[pose]} height={340} decoding="async" draggable={false} />
        </div>
      ))}
    </div>
  );
}
