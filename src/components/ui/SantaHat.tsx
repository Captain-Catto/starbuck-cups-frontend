import { useId } from "react";

/**
 * Santa hat drawn as an SVG, sized by className. The red cone flops to the right and ends in a
 * pompom; the white fur brim sits at the bottom so the hat can be "worn" on a frame's corner.
 */
export function SantaHat({ className }: { className?: string }) {
  // Gradient ids must be unique per hat: with a shared id, a hat whose copy sits in a hidden subtree
  // (the desktop header on phones) makes every other hat lose its fill.
  const id = `santa-hat${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`; // useId may contain characters url(#…) dislikes
  const red = `${id}-red`;
  const fur = `${id}-fur`;
  return (
    <svg viewBox="0 0 120 100" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={red} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="100%" stopColor="#991b1b" />
        </linearGradient>
        <radialGradient id={fur} cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#d4d4d8" />
        </radialGradient>
      </defs>
      {/* Cone, bending over to the right */}
      <path
        d="M14 78 C 22 40, 46 12, 76 14 C 92 15, 104 28, 106 46 C 98 36, 88 32, 80 36 C 92 48, 96 62, 98 78 Z"
        fill={`url(#${red})`}
      />
      {/* Shading fold */}
      <path d="M80 36 C 74 50, 72 64, 72 78 L 98 78 C 96 62, 92 48, 80 36 Z" fill="#000" opacity="0.15" />
      {/* Pompom */}
      <circle cx="106" cy="50" r="10" fill={`url(#${fur})`} />
      {/* Fur brim */}
      <rect x="6" y="72" width="100" height="20" rx="10" fill={`url(#${fur})`} />
      <g fill="#ffffff" opacity="0.9">
        <circle cx="18" cy="76" r="3" />
        <circle cx="40" cy="74" r="2.5" />
        <circle cx="64" cy="77" r="3" />
        <circle cx="88" cy="74" r="2.5" />
      </g>
    </svg>
  );
}
