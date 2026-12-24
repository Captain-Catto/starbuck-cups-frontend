/**
 * A little goat (the animal of 2027) in a Tết headband peering left and right, for the Tết 404 page.
 * Shares the head and eye movements of the Christmas one (globals.css).
 */
export function LostGoat({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 140" className={className} aria-hidden="true" focusable="false">
      <g className="xmas-santa-head">
        {/* Horns */}
        <path d="M54 42C48 22 32 14 18 22C32 24 38 34 42 50Z" fill="#a8a29e" />
        <path d="M86 42C92 22 108 14 122 22C108 24 102 34 98 50Z" fill="#a8a29e" />
        {/* Ears */}
        <path d="M42 58C28 50 14 54 8 64C20 74 34 72 44 68Z" fill="#e7e5e4" />
        <path d="M98 58C112 50 126 54 132 64C120 74 106 72 96 68Z" fill="#e7e5e4" />
        <path d="M38 61C30 57 22 59 17 64C25 68 32 68 39 66Z" fill="#fca5a5" />
        <path d="M102 61C110 57 118 59 123 64C115 68 108 68 101 66Z" fill="#fca5a5" />
        {/* Beard, then the face over it */}
        <path d="M58 108Q62 128 70 134Q78 128 82 108Z" fill="#d6d3d1" />
        <path d="M70 34C90 34 100 48 98 68C96 92 86 114 70 114C54 114 44 92 42 68C40 48 50 34 70 34Z" fill="#fafaf9" />
        <ellipse cx="70" cy="98" rx="17" ry="13" fill="#fde4d3" />
        <path d="M64 93Q70 98 76 93M70 96V102M63 105Q70 109 77 104" stroke="#78716c" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        {/* Red headband with a gold coin */}
        <path d="M43 56Q70 44 97 56L98 65Q70 53 42 65Z" fill="#dc2626" />
        <circle cx="70" cy="54" r="7" fill="#facc15" />
        <rect x="67.5" y="51.5" width="5" height="5" fill="#b45309" />
        {/* Eyes, glancing side to side */}
        <g className="xmas-santa-eyes" fill="#1f2937">
          <circle cx="57" cy="77" r="3.6" />
          <circle cx="83" cy="77" r="3.6" />
        </g>
        <circle cx="50" cy="87" r="4" fill="#fca5a5" opacity="0.6" />
        <circle cx="90" cy="87" r="4" fill="#fca5a5" opacity="0.6" />
      </g>
      <text x="112" y="112" fontSize="22" fontWeight="700" fill="#fde047" className="xmas-question">?</text>
    </svg>
  );
}
