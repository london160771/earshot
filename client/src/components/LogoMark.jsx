const TRACE =
  'M5.5 17 C7 17 7.4 11 8.9 11 C10.4 11 10.8 23 12.3 23 C13.8 23 14.2 13.5 15.7 13.5 C17.2 13.5 17.4 19 19 19 C21 19 22.5 9.5 25.5 9.5';
const SIZE = 28;

export function LogoMark({ live = false }) {
  return (
    <svg
      className={live ? 'logo-mark is-live' : 'logo-mark'}
      viewBox="0 0 32 32"
      width={SIZE}
      height={SIZE}
      aria-hidden="true"
      focusable="false"
    >
      <rect className="logo-tile" x="0.5" y="0.5" width="31" height="31" rx="7.5" />
      <path className="logo-trace" d={TRACE} pathLength="1" />
      <circle className="logo-dot" cx="25.5" cy="9.5" r="2.6" />
    </svg>
  );
}
