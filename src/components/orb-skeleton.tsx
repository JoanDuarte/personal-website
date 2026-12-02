// The disc the page shows while the orb's module loads, if the agent id is
// missing, or if the orb throws. Same size, same place, so nothing shifts.
// In its own file so the page can render it without pulling in the orb, and
// three.js with it.
export function OrbSkeleton() {
  return <div aria-hidden className="h-14 w-14 rounded-full bg-primary/25" />;
}
