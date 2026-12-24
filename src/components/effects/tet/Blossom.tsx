/** Five-petal apricot blossom (hoa mai) for use inside an SVG, centred on (x, y) with radius r. */
export function Blossom({ x, y, r, fill = "#facc15" }: { x: number; y: number; r: number; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${r / 10})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="0" cy="-5.6" rx="3.9" ry="4.6" fill={fill} transform={`rotate(${a})`} />
      ))}
      <circle r="2.6" fill="#b45309" />
      <circle r="1.2" fill="#fef3c7" />
    </g>
  );
}

const TWIGS = "M118 6C96 10 78 20 62 36C50 48 34 54 12 56M84 17C80 30 82 42 90 54M62 36C54 28 44 24 32 24M42 50C40 60 34 68 26 74";
const FLOWERS: [number, number, number][] = [
  [100, 11, 8], [84, 20, 10], [90, 54, 9], [62, 36, 11], [32, 24, 9], [40, 51, 10], [12, 56, 8], [26, 74, 7],
];
const BUDS: [number, number][] = [[72, 24], [84, 38], [48, 26], [24, 55], [34, 64]];

/** Branch of apricot blossoms growing from its top right corner (mirror it for a left one), sized by className. */
export function BlossomBranch({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 84" className={className} aria-hidden="true" focusable="false">
      <path d={TWIGS} stroke="#78350f" strokeWidth="3" strokeLinecap="round" fill="none" />
      {BUDS.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="3" fill="#a3e635" />
      ))}
      {FLOWERS.map(([x, y, r]) => (
        <Blossom key={`${x}-${y}`} x={x} y={y} r={r} />
      ))}
    </svg>
  );
}

const PETALS = 10;

/**
 * Apricot blossoms flying out from the middle of the parent (which must be `relative`) and fading.
 * Remount it with a new `key` to play it again. Purely decorative.
 */
export function BlossomBurst() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
      {Array.from({ length: PETALS }, (_, i) => {
        const angle = (i / PETALS) * Math.PI * 2;
        const distance = 60 + (i % 3) * 14;
        return (
          <svg
            key={i}
            viewBox="-11 -11 22 22"
            className="xmas-burst absolute left-1/2 top-1/2 size-4"
            style={
              {
                "--dx": `${Math.round(Math.cos(angle) * distance)}px`,
                "--dy": `${Math.round(Math.sin(angle) * distance * 0.6)}px`,
              } as React.CSSProperties
            }
          >
            <Blossom x={0} y={0} r={10} fill={i % 3 === 0 ? "#f9a8d4" : "#facc15"} />
          </svg>
        );
      })}
    </span>
  );
}
