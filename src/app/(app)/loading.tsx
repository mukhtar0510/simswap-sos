export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-4">
      <div className="h-7 w-48 animate-pulse rounded-control bg-surface-2" />
      <div className="grid gap-3 md:grid-cols-3">
        <div className="glass h-36 animate-pulse rounded-card" />
        <div className="glass h-36 animate-pulse rounded-card" />
        <div className="glass h-36 animate-pulse rounded-card" />
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
