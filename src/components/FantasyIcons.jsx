/**
 * Custom D&D fantasy icons matching Lucide stroke weight & sizing.
 */
export function SummonSigilIcon({ className = 'w-4 h-4', style }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
      aria-hidden="true"
    >
      {/* Arcane summoning ring / portal */}
      <ellipse cx="12" cy="17.5" rx="8.5" ry="3.2" />
      <ellipse cx="12" cy="17.5" rx="4.2" ry="1.5" opacity="0.65" />
      {/* Rising rune rays / ethereal diamond spirit */}
      <path d="M12 3.2 15.8 9.2 12 14.2 8.2 9.2Z" />
      <path d="M12 6.8v4.2" />
      <path d="M5.2 11.4 6.6 15.6" opacity="0.7" />
      <path d="M18.8 11.4 17.4 15.6" opacity="0.7" />
    </svg>
  );
}

export function AdventurerSatchelIcon({ className = 'w-4 h-4', style }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
      aria-hidden="true"
    >
      {/* Rolled bedroll strapped across the top */}
      <rect x="6.5" y="3.2" width="11" height="3.2" rx="1.6" />
      <path d="M9.5 3.2v3.2" opacity="0.75" />
      <path d="M14.5 3.2v3.2" opacity="0.75" />
      {/* Main rugged adventurer pack body */}
      <path d="M6.2 7.2h11.6a1.8 1.8 0 0 1 1.8 1.8v9.2a2.6 2.6 0 0 1-2.6 2.6H7a2.6 2.6 0 0 1-2.6-2.6V9a1.8 1.8 0 0 1 1.8-1.8Z" />
      {/* Pointed leather flap */}
      <path d="M4.4 10.6c2.6 1.8 5.2 2.7 7.6 2.7s5-.9 7.6-2.7" />
      {/* Central leather strap & brass buckle */}
      <path d="M12 13.3v3.5" />
      <rect x="10.4" y="12.2" width="3.2" height="2.6" rx="0.6" />
      {/* Side leather bedroll / flask strap loops */}
      <path d="M8 16.4v2" opacity="0.7" />
      <path d="M16 16.4v2" opacity="0.7" />
    </svg>
  );
}

export function SorceryCrystalIcon({ className = 'w-4 h-4', style }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
      aria-hidden="true"
    >
      {/* Faceted blood-arcane crystal */}
      <polygon points="12,2.4 17.6,8.2 15.6,17.8 12,21.6 8.4,17.8 6.4,8.2" />
      <path d="M12 2.4v19.2" opacity="0.55" />
      <path d="M6.4 8.2 12 10.6l5.6-2.4" opacity="0.72" />
      {/* Orbiting arcane sigil notches */}
      <path d="M3.2 12h1.6" opacity="0.7" />
      <path d="M19.2 12h1.6" opacity="0.7" />
      <path d="M4.2 6.8 5.4 7.7" opacity="0.55" />
      <path d="M19.8 6.8 18.6 7.7" opacity="0.55" />
    </svg>
  );
}
