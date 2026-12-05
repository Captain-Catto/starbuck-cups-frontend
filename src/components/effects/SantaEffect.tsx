"use client";

import { type CSSProperties, useEffect, useState } from "react";
import { DEFAULT_SANTA_SETTINGS, type SantaSettings } from "@/store/effectSettingsSlice";

/**
 * Santa's sleigh, pulled by two reindeer (the lead one with a glowing red nose), flying across the
 * screen from the left edge to the right one, then again every `interval` seconds.
 *
 * Everything is drawn in inline SVG (no image request) and moved with CSS transforms plus SVG
 * <animate> for the reins, so the browser animates it on the compositor without per-frame
 * JavaScript. Between two flights nothing is mounted. Visitors who asked their OS to reduce
 * motion never see it.
 */

const BASE_WIDTH = 430; // px at size 1 on desktop
const PHONE_SCALE = 0.62;
const PHONE_SPEEDUP = 0.7; // a narrower screen is crossed in less time
const FIRST_FLIGHT_DELAY_MS = 3000;

const CSS = `
.sfx-flight{position:fixed;left:0;z-index:45;pointer-events:none;will-change:transform;animation:sfx-run var(--sfx-duration) linear forwards}
.sfx-flight svg{display:block;width:100%;height:auto;overflow:visible}
.sfx-fly{animation:sfx-fly 2.2s ease-in-out infinite}
.sfx .lf,.sfx .lb,.sfx .arm,.sfx .tip,.sfx .sp,.sfx .sack,.sfx .glow{transform-box:fill-box}
.sfx .lf{transform-origin:50% 0;animation:sfx-lf .5s ease-in-out infinite}
.sfx .lb{transform-origin:50% 0;animation:sfx-lb .5s ease-in-out infinite}
.sfx .far{animation-delay:-.08s}
.sfx .deer{animation:sfx-bob .5s ease-in-out infinite}
.sfx .lead{animation-delay:-.12s}
.sfx .sled{animation:sfx-bob .5s ease-in-out infinite;animation-delay:-.25s}
.sfx .sack{transform-origin:50% 100%;animation:sfx-sack .5s ease-in-out infinite;animation-delay:-.12s}
.sfx .arm{transform-origin:0 100%;animation:sfx-wave .8s ease-in-out infinite}
.sfx .tip{transform-origin:100% 30%;animation:sfx-wind .45s ease-in-out infinite}
.sfx .glow{transform-origin:center;animation:sfx-blink 1s ease-in-out infinite}
.sfx .sp{transform-origin:center;animation:sfx-spark 1.2s ease-out infinite;opacity:0}
@keyframes sfx-run{from{transform:translateX(-100%)}to{transform:translateX(100vw)}}
@keyframes sfx-fly{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-34px) rotate(3deg)}}
@keyframes sfx-lf{0%,100%{transform:rotate(-38deg)}50%{transform:rotate(24deg)}}
@keyframes sfx-lb{0%,100%{transform:rotate(32deg)}50%{transform:rotate(-26deg)}}
@keyframes sfx-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
@keyframes sfx-sack{0%,100%{transform:translateY(0) scaleY(1)}40%{transform:translateY(-5px) scaleY(1.04)}70%{transform:translateY(0) scaleY(.96)}}
@keyframes sfx-wave{0%,100%{transform:rotate(-12deg)}50%{transform:rotate(28deg)}}
@keyframes sfx-wind{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(12deg)}}
@keyframes sfx-blink{0%,100%{opacity:.15;transform:scale(.7)}50%{opacity:.8;transform:scale(1.3)}}
@keyframes sfx-spark{0%{opacity:0;transform:translateX(0) scale(.2)}25%{opacity:1;transform:translateX(-6px) scale(1)}100%{opacity:0;transform:translateX(-40px) scale(.3)}}
`;

const GOLD = "#f2c14e";
const STAR_COLORS = ["#ffd54f", "#fff3b0", "#ffe082"];

// Sparkles trailing behind the runners: [x, y, size]
const STARS = Array.from({ length: 10 }, (_, i) => ({
  x: 4 + ((i * 17) % 48),
  y: 104 + ((i * 23) % 54),
  s: 3 + (i % 4),
  delay: -(i * 0.17),
  color: STAR_COLORS[i % 3],
}));

function Star({ x, y, s, delay, color }: (typeof STARS)[number]) {
  const q = s * 0.25;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path
        className="sp"
        fill={color}
        style={{ animationDelay: `${delay}s` }}
        d={`M0 -${s}L${q} -${q}L${s} 0L${q} ${q}L0 ${s}L-${q} ${q}L-${s} 0L-${q} -${q}Z`}
      />
    </g>
  );
}

function Leg({ x, y, color, className }: { x: number; y: number; color: string; className: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={className}>
        <path d="M0 0L3 16L-1 31" fill="none" stroke={color} strokeWidth="5.5" strokeLinecap="round" />
        <path d="M-1 30L-1 34" stroke="#2b1a0e" strokeWidth="6.5" strokeLinecap="round" />
      </g>
    </g>
  );
}

function Reindeer({ x, y, lead }: { x: number; y: number; lead?: boolean }) {
  return (
    <g className={lead ? "deer lead" : "deer"}>
      <g transform={`translate(${x} ${y})`}>
        <Leg x={46} y={58} color="#5d3a1a" className="lb far" />
        <Leg x={96} y={58} color="#5d3a1a" className="lf far" />
        <path d="M28 42Q20 36 22 30Q30 32 32 40Z" fill="#f3e5d0" />
        <path d="M28 44Q30 30 58 30Q92 28 104 38Q112 46 108 58Q100 66 70 66Q38 66 30 58Q26 52 28 44Z" fill="#8b5a2b" />
        <path d="M40 60Q70 70 100 58Q90 65 70 65Q50 65 40 60Z" fill="#c49a6c" />
        <path d="M62 31Q58 48 64 66" fill="none" stroke="#b71c1c" strokeWidth="5" />
        <circle cx="61" cy="40" r="1.6" fill="#ffd54f" />
        <circle cx="62" cy="52" r="1.6" fill="#ffd54f" />
        <path d="M96 40Q102 22 112 10L126 16Q118 32 110 54Z" fill="#8b5a2b" />
        <ellipse cx="106" cy="46" rx="6" ry="9" fill="#f3e5d0" />
        <path d="M100 38Q108 48 118 30" fill="none" stroke={GOLD} strokeWidth="4" strokeLinecap="round" />
        <circle cx="106" cy="42" r="3.2" fill="#ffd54f" />
        <circle cx="113" cy="38" r="3.2" fill="#ffd54f" />
        <path
          d="M116 0Q110 -14 98 -18M108 -12Q100 -12 96 -20M105 -15Q105 -24 101 -29M124 -2Q128 -16 140 -20M132 -13Q140 -13 144 -22M128 -9Q134 -22 132 -28"
          fill="none"
          stroke="#d7b47a"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <ellipse cx="113" cy="3" rx="7" ry="3.2" fill="#6d4420" transform="rotate(-28 113 3)" />
        <ellipse cx="113" cy="3" rx="4" ry="1.5" fill="#d7a3a3" transform="rotate(-28 113 3)" />
        <ellipse cx="124" cy="10" rx="13" ry="9" fill="#8b5a2b" transform="rotate(15 124 10)" />
        <ellipse cx="137" cy="15" rx="8" ry="6" fill="#a0703f" />
        <circle cx="124" cy="6" r="2.2" fill="#212121" />
        <circle cx="124.8" cy="5.2" r=".8" fill="#fff" />
        {lead ? (
          <>
            <circle className="glow" cx="144" cy="16" r="11" fill="#ff5252" />
            <circle cx="144" cy="16" r="5" fill="#ff1744" />
            <circle cx="142.5" cy="14.5" r="1.5" fill="#ffcdd2" />
          </>
        ) : (
          <circle cx="144" cy="16" r="3.8" fill="#3e2723" />
        )}
        <Leg x={56} y={60} color="#7a4b22" className="lb" />
        <Leg x={104} y={60} color="#7a4b22" className="lf" />
      </g>
    </g>
  );
}

// A golden line swaying with the gallop: `from` and `to` stay put, the middle sags and lifts.
function Rein({ from, to, sag, width = 2 }: { from: string; to: string; sag: [string, string]; width?: number }) {
  const a = `M${from}Q${sag[0]} ${to}`;
  const b = `M${from}Q${sag[1]} ${to}`;
  return (
    <path fill="none" stroke={GOLD} strokeWidth={width} strokeLinecap="round" d={a}>
      <animate attributeName="d" dur=".5s" repeatCount="indefinite" values={`${a};${b};${a}`} />
    </path>
  );
}

function SantaSleigh() {
  return (
    <svg className="sfx" viewBox="0 0 570 175" aria-hidden="true" focusable="false">
      {STARS.map((star, i) => (
        <Star key={i} {...star} />
      ))}
      <Rein from="266 86" to="312 98" sag={["290 104", "290 94"]} />
      <Rein from="358 102" to="462 100" sag={["410 116", "410 106"]} />
      <g className="sled">
        <path d="M30 60Q22 62 24 86Q26 116 50 124L62 124L60 72Q54 58 30 60Z" fill="#b71c1c" />
        <path d="M30 60Q54 58 60 72" fill="none" stroke={GOLD} strokeWidth="3" />
        <g className="sack">
          <path d="M58 112Q46 72 70 54Q82 46 94 56Q112 72 104 112Z" fill="#2e7d32" />
          <path d="M66 56Q80 46 92 56" fill="none" stroke={GOLD} strokeWidth="3.5" />
          <rect x="62" y="38" width="15" height="13" rx="1.5" fill="#1565c0" />
          <path d="M69.5 38V51M62 44.5H77" stroke="#ffd54f" strokeWidth="2" />
          <rect x="79" y="31" width="13" height="16" rx="1.5" fill="#f9a825" />
          <path d="M85.5 31V47M79 39H92" stroke="#c62828" strokeWidth="2" />
          <circle cx="72" cy="76" r="3" fill="#ffd54f" />
          <circle cx="88" cy="92" r="2.5" fill="#ffd54f" />
        </g>
        {/* Santa */}
        <ellipse cx="130" cy="94" rx="34" ry="30" fill="#d32f2f" />
        <path d="M130 66V118" stroke="#fafafa" strokeWidth="6" />
        <rect x="96" y="98" width="68" height="9" rx="2" fill="#212121" />
        <rect x="123" y="96" width="14" height="13" rx="2" fill="none" stroke={GOLD} strokeWidth="3" />
        <path d="M104 70Q130 60 156 70L152 80Q130 72 108 80Z" fill="#fafafa" />
        <circle cx="132" cy="52" r="17" fill="#f6c9a8" />
        <path d="M113 54Q112 88 132 93Q152 88 151 54Q145 65 132 63Q119 65 113 54Z" fill="#fafafa" />
        <path
          d="M120 74Q126 80 132 78M134 80Q140 80 144 74M124 84Q132 88 140 84"
          fill="none"
          stroke="#e0e0e0"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path d="M121 64Q127 57 132 62Q137 57 143 64Q137 69 132 66Q127 69 121 64Z" fill="#eeeeee" />
        <circle cx="121" cy="58" r="4" fill="#f48fb1" opacity=".7" />
        <circle cx="144" cy="58" r="4" fill="#f48fb1" opacity=".7" />
        <circle cx="132" cy="58" r="3.4" fill="#ef9a9a" />
        <path d="M123 51q3.5 -3.5 7 0M135 51q3.5 -3.5 7 0" fill="none" stroke="#3e2723" strokeWidth="2" strokeLinecap="round" />
        <path d="M122 45q4 -3 8 0M135 45q4 -3 8 0" fill="none" stroke="#fafafa" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M116 42Q120 20 138 20Q150 24 150 42Z" fill="#d32f2f" />
        <g className="tip">
          <path d="M136 21Q114 14 102 26L106 31Q118 22 141 26Z" fill="#d32f2f" />
          <circle cx="101" cy="29" r="6.5" fill="#fafafa" />
        </g>
        <rect x="113" y="38" width="40" height="10" rx="5" fill="#fafafa" />
        <path d="M108 88L172 100" stroke="#d32f2f" strokeWidth="9" strokeLinecap="round" />
        <rect x="166" y="94" width="5" height="12" rx="2" fill="#fafafa" transform="rotate(10 168 100)" />
        <circle cx="176" cy="101" r="6.5" fill="#2e7d32" />
        <g className="arm">
          <path d="M156 82L176 52" stroke="#d32f2f" strokeWidth="9" strokeLinecap="round" />
          <rect x="171" y="50" width="12" height="5" rx="2" fill="#fafafa" transform="rotate(-56 177 52)" />
          <circle cx="179" cy="46" r="7" fill="#2e7d32" />
        </g>
        {/* Sleigh front panel, trim and runners */}
        <path
          d="M40 104H206Q236 104 246 88Q254 74 268 78Q274 82 268 88Q260 88 256 98Q244 140 200 140H86Q46 140 40 104Z"
          fill="#c62828"
        />
        <path d="M40 104H206Q236 104 246 88Q254 74 268 78" fill="none" stroke={GOLD} strokeWidth="4" strokeLinecap="round" />
        <path d="M90 122q12 -12 24 0q12 12 24 0q12 -12 24 0q12 12 24 0" fill="none" stroke={GOLD} strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="78" cy="122" r="3" fill="#ffd54f" />
        <circle cx="200" cy="122" r="3" fill="#ffd54f" />
        <circle cx="232" cy="110" r="2.5" fill="#ffd54f" />
        <path d="M84 140V151M196 140V151" stroke={GOLD} strokeWidth="3.5" />
        <path d="M36 152H234Q262 152 266 134Q268 124 258 124" fill="none" stroke={GOLD} strokeWidth="5" strokeLinecap="round" />
      </g>
      <Rein from="176 101" to="512 98" sag={["330 128", "330 112"]} width={1.8} />
      <Reindeer x={250} y={60} />
      <Reindeer x={400} y={60} lead />
    </svg>
  );
}

interface SantaEffectProps {
  santaSettings?: SantaSettings;
}

export default function SantaEffect({ santaSettings }: SantaEffectProps) {
  const { interval, duration, size, altitude } = { ...DEFAULT_SANTA_SETTINGS, ...santaSettings };
  // Increments for every flight; null while nothing is flying.
  const [flight, setFlight] = useState<number | null>(null);
  const [isPhone, setIsPhone] = useState(false);
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const phone = window.matchMedia("(max-width: 767px)");
    const sync = () => {
      setAllowed(!reduce.matches);
      setIsPhone(phone.matches);
    };
    sync();
    reduce.addEventListener("change", sync);
    phone.addEventListener("change", sync);
    return () => {
      reduce.removeEventListener("change", sync);
      phone.removeEventListener("change", sync);
    };
  }, []);

  // The first flight starts a few seconds after the page is ready; the next one is scheduled when
  // a flight ends (onAnimationEnd below), so a slow or paused tab never stacks flights.
  useEffect(() => {
    if (!allowed) return;
    const timer = window.setTimeout(() => setFlight(1), FIRST_FLIGHT_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [allowed]);

  const [nextFlightAt, setNextFlightAt] = useState<number | null>(null);
  useEffect(() => {
    if (nextFlightAt === null) return;
    const timer = window.setTimeout(
      () => setFlight((n) => (n ?? 0) + 1),
      Math.max(0, nextFlightAt - Date.now())
    );
    return () => window.clearTimeout(timer);
  }, [nextFlightAt]);

  if (!allowed || flight === null) return <style>{CSS}</style>;

  const width = BASE_WIDTH * size * (isPhone ? PHONE_SCALE : 1);
  const seconds = Math.max(2, duration * (isPhone ? PHONE_SPEEDUP : 1));

  return (
    <>
      <style>{CSS}</style>
      <div
        key={flight}
        className="sfx-flight"
        style={
          {
            top: `${altitude}vh`,
            width: `${width}px`,
            "--sfx-duration": `${seconds}s`,
          } as CSSProperties
        }
        onAnimationEnd={(e) => {
          // Only the crossing itself ends; the looping animations inside never do.
          if (e.target !== e.currentTarget) return;
          setFlight(null);
          setNextFlightAt(Date.now() + interval * 1000);
        }}
      >
        <div className="sfx-fly">
          <SantaSleigh />
        </div>
      </div>
    </>
  );
}
