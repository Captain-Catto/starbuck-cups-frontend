"use client";

import type { CSSProperties, ReactNode } from "react";
import { useTetTheme } from "@/hooks/useTetTheme";
import { Blossom } from "./Blossom";

const SILHOUETTE = "#1f2937";
const ROOF = "#7f1d1d";
const LIGHT = "#facc15";
const YELLOW = "#facc15"; // hoa mai
const PINK = "#f9a8d4"; // hoa đào

const delay = (s: number): CSSProperties => ({ animationDelay: `${s}s` });

// Each tile is 800×70 with the ground at y=60. The gap at 290–440 holds a building.
const BAMBOO = [24, 36, 48, 560, 572, 584, 770, 782];
const TREES: [number, string][] = [[110, YELLOW], [215, PINK], [490, PINK], [670, YELLOW]];
const CROWN: [number, number][] = [[-16, 30], [-9, 20], [0, 14], [9, 21], [17, 31], [-4, 29], [7, 33]];

/** Bare trunk covered in blossoms. */
function FlowerTree({ x, fill }: { x: number; fill: string }) {
  return (
    <g>
      <path
        d={`M${x} 60V38M${x} 46L${x - 14} 32M${x} 42L${x + 15} 32M${x} 38L${x - 7} 22M${x} 38L${x + 7} 22`}
        stroke="#57341c"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />
      {CROWN.map(([dx, y]) => (
        <Blossom key={dx} x={x + dx} y={y} r={5} fill={fill} />
      ))}
    </g>
  );
}

function Bamboo({ x }: { x: number }) {
  const top = 12 + (x % 5) * 3;
  return (
    <g stroke={SILHOUETTE} fill="none" strokeLinecap="round">
      <path d={`M${x} 60Q${x - 1} 34 ${x + 5} ${top}`} strokeWidth="2.2" />
      <path
        d={`M${x + 1} 38L${x + 11} 32M${x + 1} 32L${x - 8} 27M${x + 3} 24L${x + 12} 20M${x + 5} ${top}L${x + 13} ${top + 4}`}
        strokeWidth="2.6"
      />
    </g>
  );
}

function Lantern({ x, y, d = 0 }: { x: number; y: number; d?: number }) {
  return (
    <g className="tet-lantern" style={delay(d)}>
      <path d={`M${x} ${y - 3}V${y}M${x} ${y + 6}V${y + 9}`} stroke={LIGHT} strokeWidth="0.8" />
      <ellipse cx={x} cy={y + 3} rx="3.6" ry="3.1" fill="#dc2626" />
      <ellipse cx={x} cy={y + 3} rx="1.4" ry="3.1" fill="#f87171" />
    </g>
  );
}

function Window({ x, y, w, h, d = 0 }: { x: number; y: number; w: number; h: number; d?: number }) {
  return <rect x={x} y={y} width={w} height={h} fill={LIGHT} className="xmas-window" style={delay(d)} />;
}

/** Tiled-roof house with curved eaves, couplets by the door and two lanterns. */
function TiledHouse() {
  return (
    <>
      <path d="M326 60V38H404V60Z" fill={SILHOUETTE} />
      <path d="M314 38Q326 36 336 20H394Q404 36 416 38Z" fill={ROOF} />
      <path d="M332 20H398" stroke="#ca8a04" strokeWidth="2" strokeLinecap="round" />
      <Window x={333} y={44} w={11} h={8} d={0.4} />
      <Window x={386} y={44} w={11} h={8} d={1.5} />
      <rect x="357" y="43" width="16" height="17" fill="#78350f" />
      <rect x="352" y="43" width="3" height="14" fill="#dc2626" />
      <rect x="375" y="43" width="3" height="14" fill="#dc2626" />
      <Lantern x={349} y={42} />
      <Lantern x={381} y={42} d={1.2} />
    </>
  );
}

/** Village gate with a two-tier roof and an arched way through. */
function VillageGate() {
  return (
    <>
      <path d="M334 60V34H396V60H379V50Q365 36 351 50V60Z" fill={SILHOUETTE} />
      <path d="M322 34Q333 32 338 25H392Q397 32 408 34Z" fill={ROOF} />
      <path d="M346 25V18H384V25Z" fill={SILHOUETTE} />
      <path d="M336 18Q346 16 350 9H380Q384 16 394 18Z" fill={ROOF} />
      <path d="M347 9H383" stroke="#ca8a04" strokeWidth="1.8" strokeLinecap="round" />
      <Window x={360} y={19.5} w={10} h={4} d={0.8} />
      <Lantern x={342} y={39} d={0.3} />
      <Lantern x={388} y={39} d={1.6} />
    </>
  );
}

/** Thatched cottage with a cây nêu (the Tết pole) next to it. */
function CottageWithPole() {
  return (
    <>
      <path d="M346 60V42H410V60Z" fill={SILHOUETTE} />
      <path d="M336 44Q352 24 378 22Q404 24 420 44Z" fill="#78501f" />
      <Window x={353} y={47} w={10} h={7} d={1} />
      <Window x={393} y={47} w={10} h={7} d={2.1} />
      <rect x="372" y="46" width="12" height="14" fill="#451a03" />
      <path d="M316 60V10Q317 2 328 5" stroke="#65a30d" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <path d="M316 14L309 11M316 18L323 15" stroke="#65a30d" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M328 5V8" stroke={LIGHT} strokeWidth="0.8" />
      <rect x="325.5" y="8" width="5" height="13" fill="#dc2626" />
      <path d="M328 10V19" stroke={LIGHT} strokeWidth="1.2" strokeDasharray="2 1.2" />
    </>
  );
}

function Tile({ building, mirrored }: { building: ReactNode; mirrored?: boolean }) {
  return (
    <svg
      viewBox="0 0 800 70"
      className="block h-full w-auto max-w-none shrink-0"
      style={mirrored ? { transform: "scaleX(-1)" } : undefined}
    >
      <path d="M0 70V58H800V70Z" fill={SILHOUETTE} />
      {BAMBOO.map((x) => (
        <Bamboo key={x} x={x} />
      ))}
      {TREES.map(([x, fill]) => (
        <FlowerTree key={x} x={x} fill={fill} />
      ))}
      {building}
    </svg>
  );
}

/**
 * A village at Tết along the top of the footer: tiled houses, the village gate and a cây nêu between
 * bamboo and blossoming mai and đào trees. Laid out like the Christmas village (fixed height, centred,
 * the overflow clipped), so it reaches both edges on any screen.
 */
export function TetFooterScene() {
  const on = useTetTheme();
  if (!on) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none flex h-14 justify-center overflow-hidden md:h-16">
      <Tile building={<VillageGate />} mirrored />
      <Tile building={<TiledHouse />} />
      <Tile building={<CottageWithPole />} />
      <Tile building={<VillageGate />} />
      <Tile building={<TiledHouse />} mirrored />
    </div>
  );
}
