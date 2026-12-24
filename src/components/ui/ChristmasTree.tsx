import { useId } from "react";

const ORNAMENTS: [number, number, string][] = [
  [27, 30, "#f87171"],
  [38, 40, "#fbbf24"],
  [22, 50, "#60a5fa"],
  [40, 60, "#f472b6"],
  [18, 70, "#fbbf24"],
  [32, 74, "#f87171"],
  [46, 80, "#60a5fa"],
];

/** Three-tier pine with a gold star and twinkling baubles, sized by className (keeps a 64×100 ratio). */
export function ChristmasTree({ className }: { className?: string }) {
  const id = `xmas-tree${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const green = `${id}-green`;
  const star = `${id}-star`;
  return (
    <svg viewBox="0 0 64 100" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={green} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4ade80" />
          <stop offset="1" stopColor="#166534" />
        </linearGradient>
        <radialGradient id={star}>
          <stop offset="0" stopColor="#fef3c7" />
          <stop offset="1" stopColor="#f59e0b" />
        </radialGradient>
      </defs>
      <rect x="27" y="86" width="10" height="12" rx="1.5" fill="#78350f" />
      <path d="M32 48 L60 88 Q32 82 4 88 Z" fill={`url(#${green})`} />
      <path d="M32 28 L53 64 Q32 58 11 64 Z" fill={`url(#${green})`} />
      <path d="M32 10 L46 40 Q32 35 18 40 Z" fill={`url(#${green})`} />
      {/* tinsel */}
      <path d="M15 52 Q32 60 47 49 M10 76 Q32 86 54 74" stroke="#fde68a" strokeWidth="1.2" fill="none" opacity="0.7" />
      {ORNAMENTS.map(([cx, cy, color], i) => (
        <circle
          key={i}
          cx={cx}
          cy={cy}
          r="2.6"
          fill={color}
          className="xmas-bulb"
          style={{ color, animationDelay: `${(i * 0.37) % 2.6}s` }}
        />
      ))}
      <path
        d="M32 0 L34.4 5.6 L40.4 6 L35.8 9.8 L37.3 15.7 L32 12.4 L26.7 15.7 L28.2 9.8 L23.6 6 L29.6 5.6 Z"
        fill={`url(#${star})`}
        style={{ filter: "drop-shadow(0 0 3px #fbbf24)" }}
      />
    </svg>
  );
}
