export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-4">
      <div className="h-7 w-48 animate-pulse rounded-control bg-surface-2" />
      <div className="grid gap-3 md:grid-cols-3">
        <div className="h-36 animate-pulse rounded-card bg-surface" />
        <div className="h-36 animate-pulse rounded-card bg-surface" />
        <div className="h-36 animate-pulse rounded-card bg-surface" />
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
