/** Small wrapped present: red box, gold ribbon and bow. Sized by className. */
export function GiftIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      {/* Bow */}
      <path d="M12 7.5C10.5 4.2 6.8 3.6 6.3 5.6C5.9 7.2 8.6 7.9 12 7.5Z" fill="#f59e0b" />
      <path d="M12 7.5C13.5 4.2 17.2 3.6 17.7 5.6C18.1 7.2 15.4 7.9 12 7.5Z" fill="#f59e0b" />
      {/* Lid and box */}
      <rect x="3.5" y="7.5" width="17" height="4" rx="1" fill="#ef4444" />
      <rect x="5" y="11.5" width="14" height="9" rx="1" fill="#dc2626" />
      {/* Ribbon */}
      <rect x="10.75" y="7.5" width="2.5" height="13" fill="#fbbf24" />
      <rect x="3.5" y="10.6" width="17" height="0.9" fill="#b91c1c" opacity="0.6" />
    </svg>
  );
}
