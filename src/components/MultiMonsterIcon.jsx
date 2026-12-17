export default function MultiMonsterIcon({ className = 'w-5 h-5' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Верхний монстр в центре */}
      <path d="M9.6 5.2 8.7 2.6" />
      <path d="M14.4 5.2 15.3 2.6" />
      <path d="M8.8 8.7a3.2 3.2 0 0 1 6.4 0" />
      <circle cx="10.8" cy="7.5" r="0.55" fill="currentColor" stroke="none" />
      <circle cx="13.2" cy="7.5" r="0.55" fill="currentColor" stroke="none" />
      {/* Левый монстр */}
      <path d="M3.4 10.6 2.3 7.6" />
      <path d="M9.6 10.6 10.7 7.6" />
      <path d="M2.8 14.3a3.7 3.7 0 0 1 7.4 0c0 1.4-.6 2.5-1.5 3.3V19.8H4.3v-2.2c-.9-.8-1.5-1.9-1.5-3.3Z" />
      <circle cx="5.2" cy="13.8" r="0.6" fill="currentColor" stroke="none" />
      <circle cx="7.8" cy="13.8" r="0.6" fill="currentColor" stroke="none" />
      {/* Правый монстр */}
      <path d="M14.4 10.6 13.3 7.6" />
      <path d="M20.6 10.6 21.7 7.6" />
      <path d="M13.8 14.3a3.7 3.7 0 0 1 7.4 0c0 1.4-.6 2.5-1.5 3.3V19.8h-4.4v-2.2c-.9-.8-1.5-1.9-1.5-3.3Z" />
      <circle cx="16.2" cy="13.8" r="0.6" fill="currentColor" stroke="none" />
      <circle cx="18.8" cy="13.8" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}
