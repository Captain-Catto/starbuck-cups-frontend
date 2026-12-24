"use client";

import type { CSSProperties, ReactNode } from "react";
import { useChristmasTheme } from "@/hooks/useChristmasTheme";

const SILHOUETTE = "#1f2937";
const SNOW = "#e5e7eb";
const LIGHT = "#facc15";
const BULBS = ["#f87171", "#fbbf24", "#4ade80", "#60a5fa"];

// Each tile is 800×70 with the ground at y=60. Trees are [x, height]; the gap at 290–440 holds a house.
const TREES = [
  [30, 44], [70, 58], [105, 36], [180, 50], [215, 62], [250, 40],
  [470, 46], [505, 60], [545, 38], [620, 54], [660, 42], [720, 58], [765, 40],
];

function tree([x, h]: number[]) {
  return `M${x} ${60 - h}L${x + h * 0.22} ${60 - h * 0.62}H${x + h * 0.12}L${x + h * 0.32} ${60 - h * 0.28}H${x + h * 0.2}L${x + h * 0.4} 60H${x - h * 0.4}L${x - h * 0.2} ${60 - h * 0.28}H${x - h * 0.32}L${x - h * 0.12} ${60 - h * 0.62}H${x - h * 0.22}Z`;
}

const delay = (s: number): CSSProperties => ({ animationDelay: `${s}s` });

/** Three puffs rising from a chimney top at (x, y), one after another. */
function Smoke({ x, y }: { x: number; y: number }) {
  return (
    <g fill="#9ca3af">
      {[0, 1.3, 2.6].map((d) => (
        <circle key={d} cx={x} cy={y - 2} r="2.4" className="xmas-smoke" style={delay(d)} />
      ))}
    </g>
  );
}

function Window({ x, y, w = 8, h = 8, d = 0 }: { x: number; y: number; w?: number; h?: number; d?: number }) {
  return <rect x={x} y={y} width={w} height={h} fill={LIGHT} className="xmas-window" style={delay(d)} />;
}

/** Snowy cottage with a chimney, the original house. */
function Cottage() {
  return (
    <>
      <path d="M330 60V36L365 14L400 36V60Z" fill={SILHOUETTE} />
      <rect x="380" y="16" width="8" height="14" fill={SILHOUETTE} />
      <Smoke x={384} y={16} />
      <path d="M326 37L365 12L404 37L400 39L365 17L330 39Z" fill={SNOW} />
      <Window x={342} y={40} w={10} h={9} />
      <rect x="372" y="44" width="10" height="16" fill="#78350f" />
    </>
  );
}

/** Two-storey townhouse with four windows lit at different moments. */
function Townhouse() {
  return (
    <>
      <path d="M342 60V26L365 8L388 26V60Z" fill={SILHOUETTE} />
      <rect x="348" y="14" width="7" height="10" fill={SILHOUETTE} />
      <Smoke x={351.5} y={14} />
      <path d="M338 27L365 6L392 27L388 29L365 11L342 29Z" fill={SNOW} />
      <Window x={348} y={31} w={6} h={7} d={0.4} />
      <Window x={376} y={31} w={6} h={7} d={1.6} />
      <Window x={348} y={44} w={6} h={7} d={2.2} />
      <rect x="373" y="46" width="9" height="14" fill="#78350f" />
      <circle cx="365" cy="20" r="2.5" fill={LIGHT} className="xmas-window" style={delay(1)} />
    </>
  );
}

/** Low log cabin with a wreath on the door and a string of lights along the roof. */
function Cabin() {
  const bulbs = [326, 338, 350, 362, 374, 386, 398];
  return (
    <>
      <path d="M318 60V40L365 24L412 40V60Z" fill={SILHOUETTE} />
      <rect x="392" y="22" width="8" height="12" fill={SILHOUETTE} />
      <Smoke x={396} y={22} />
      <path d="M314 41L365 22L416 41L412 43L365 27L318 43Z" fill={SNOW} />
      <path d="M322 44Q362 50 408 44" stroke="#4b5563" strokeWidth="0.6" fill="none" />
      {bulbs.map((x, i) => (
        <circle
          key={x}
          cx={x}
          cy={44 + 3 * Math.sin(((x - 322) / 86) * Math.PI)}
          r="1.4"
          fill={BULBS[i % BULBS.length]}
          className="xmas-bulb"
          style={{ color: BULBS[i % BULBS.length], ...delay(i * 0.35) }}
        />
      ))}
      <Window x={328} y={48} w={12} h={7} d={0.8} />
      <Window x={390} y={48} w={12} h={7} d={2} />
      <rect x="358" y="46" width="12" height="14" fill="#78350f" />
      <circle cx="364" cy="50" r="3" fill="none" stroke="#16a34a" strokeWidth="1.6" />
      <circle cx="364" cy="47.4" r="0.9" fill="#ef4444" />
    </>
  );
}

/** Little chapel with a steeple, a round window and a bell-tower light. */
function Chapel() {
  return (
    <>
      <path d="M352 60V36L374 20L396 36V60Z" fill={SILHOUETTE} />
      <path d="M334 60V22L341 4L348 22V60Z" fill={SILHOUETTE} />
      <path d="M332 23L341 2L350 23L348 24L341 7L334 24Z" fill={SNOW} />
      <path d="M348 37L374 18L400 37L396 39L374 23L352 39Z" fill={SNOW} />
      <Window x={338} y={28} w={6} h={8} d={0.6} />
      <circle cx="374" cy="31" r="3.5" fill={LIGHT} className="xmas-window" style={delay(1.4)} />
      <Window x={358} y={42} w={6} h={10} d={2.4} />
      <Window x={384} y={42} w={6} h={10} d={0.2} />
      <path d="M369 60V48Q374 43 379 48V60Z" fill="#78350f" />
    </>
  );
}

function Tile({ house, mirrored }: { house: ReactNode; mirrored?: boolean }) {
  return (
    <svg
      viewBox="0 0 800 70"
      className="block h-full w-auto max-w-none shrink-0"
      style={mirrored ? { transform: "scaleX(-1)" } : undefined}
    >
      <g fill={SILHOUETTE}>
        <path d="M0 70V58H800V70Z" />
        {TREES.map((t) => (
          <path key={t[0]} d={tree(t)} />
        ))}
      </g>
      {house}
    </svg>
  );
}

/**
 * A snowy village between pine trees along the top of the footer during the Christmas theme: a
 * different house in each tile, chimneys puffing smoke, windows and roof lights glowing. Tiles keep
 * their proportions at a fixed height with the cottage in the centre; whatever overflows the screen
 * is clipped, so the scene reaches both edges on any width. The footer sits below the fold, so the few
 * pixels it adds after hydration do not move anything the visitor is looking at.
 */
export function ChristmasFooterScene() {
  const on = useChristmasTheme();
  if (!on) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none flex h-14 justify-center overflow-hidden md:h-16">
      <Tile house={<Chapel />} mirrored />
      <Tile house={<Townhouse />} />
      <Tile house={<Cottage />} />
      <Tile house={<Cabin />} mirrored />
      <Tile house={<Townhouse />} mirrored />
    </div>
  );
}
