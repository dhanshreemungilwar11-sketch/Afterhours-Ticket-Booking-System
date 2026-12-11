import { cn } from '../../utils/format';

export function SkeletonBlock({ className }) {
  return <div aria-hidden="true" className={cn('skeleton rounded-lg', className)} />;
}

/** Placeholder grid shaped like event tickets, shown while events load. */
export function EventGridSkeleton({ count = 6 }) {
  return (
    <div role="status" aria-label="Loading events" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-[14px] bg-dusk">
          <SkeletonBlock className="h-40 rounded-none" />
          <div className="space-y-3 p-5">
            <SkeletonBlock className="h-6 w-3/4" />
            <SkeletonBlock className="h-4 w-1/2" />
            <SkeletonBlock className="h-4 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ListSkeleton({ rows = 3 }) {
  return (
    <div role="status" aria-label="Loading" className="space-y-4">
      {Array.from({ length: rows }, (_, i) => (
        <SkeletonBlock key={i} className="h-28 w-full" />
      ))}
    </div>
  );
}
