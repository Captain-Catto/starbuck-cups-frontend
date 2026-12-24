/**
 * Santa's head peering left and right, looking for the way (used on the Christmas 404 page). The head
 * tilts while the eyes glance the same way; both animations live in globals.css.
 */
export function LostSanta({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 140" className={className} aria-hidden="true" focusable="false">
      <g className="xmas-santa-head">
        {/* Hat */}
        <path d="M30 58C36 26 64 10 92 16C110 20 120 34 118 50C110 42 100 40 94 44C102 52 104 58 104 62Z" fill="#dc2626" />
        <circle cx="120" cy="52" r="9" fill="#f4f4f5" />
        {/* Face */}
        <circle cx="70" cy="78" r="30" fill="#fcd9b6" />
        {/* Brim */}
        <rect x="26" y="52" width="88" height="16" rx="8" fill="#f4f4f5" />
        {/* Beard */}
        <path d="M40 82C40 116 56 132 70 132C84 132 100 116 100 82C94 96 84 100 70 100C56 100 46 96 40 82Z" fill="#f4f4f5" />
        {/* Moustache */}
        <path d="M70 94C62 88 52 90 48 96C56 98 64 98 70 94C76 98 84 98 92 96C88 90 78 88 70 94Z" fill="#e4e4e7" />
        {/* Nose and cheeks */}
        <circle cx="70" cy="86" r="5" fill="#f87171" />
        <circle cx="52" cy="84" r="4" fill="#fca5a5" opacity="0.6" />
        <circle cx="88" cy="84" r="4" fill="#fca5a5" opacity="0.6" />
        {/* Eyes, glancing side to side */}
        <g className="xmas-santa-eyes" fill="#1f2937">
          <circle cx="60" cy="76" r="3.2" />
          <circle cx="80" cy="76" r="3.2" />
        </g>
        {/* Raised brows: puzzled */}
        <path d="M54 68Q60 64 65 68" stroke="#e4e4e7" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M75 66Q81 62 86 67" stroke="#e4e4e7" strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
      {/* Question mark floating beside him */}
      <text x="118" y="104" fontSize="22" fontWeight="700" fill="#fca5a5" className="xmas-question">?</text>
    </svg>
  );
}
