/**
 * Fixed, decorative background behind every page: a soft green/ink wash, a masked
 * grid, slow-floating colour orbs and rotating signal rings. Purely presentational.
 */
export function AmbientBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="ambient-wash" />
      <div className="ambient-grid" />
      <div className="ambient-orb ambient-orb-a" />
      <div className="ambient-orb ambient-orb-b" />
      <div className="ambient-orb ambient-orb-c" />
      <svg className="ambient-rings" viewBox="0 0 400 400" fill="none">
        <circle cx="200" cy="200" r="186" stroke="rgb(12 125 70 / 0.16)" strokeWidth="1" />
        <circle cx="200" cy="200" r="150" stroke="rgb(14 22 38 / 0.08)" strokeWidth="1" strokeDasharray="3 7" />
        <circle cx="200" cy="200" r="112" stroke="rgb(12 125 70 / 0.14)" strokeWidth="1" />
        <circle cx="200" cy="200" r="72" stroke="rgb(14 22 38 / 0.07)" strokeWidth="1" strokeDasharray="2 6" />
      </svg>
    </div>
  );
}
