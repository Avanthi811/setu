/**
 * Simple SVG arch bridge logo for Setu.
 * @param {{ className?: string }} props
 */
export function SetuLogo({ className = 'h-8 w-8' }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M4 25C4 16.7157 10.268 10 18 10C25.732 10 32 16.7157 32 25"
        stroke="#22d3ee"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M2 25H34" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M10 14V25M18 10V25M26 14V25" stroke="#06b6d4" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
