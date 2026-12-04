const Skeleton = ({ className = "" }: { className?: string }) => (
  <div
    aria-hidden
    className={`animate-shimmer rounded-2xl bg-linear-to-r from-cream-200 via-cream-100 to-cream-200 bg-size-[200%_100%] ${className}`}
  />
);

export const RestaurantCardSkeleton = () => (
  <div className="overflow-hidden rounded-3xl bg-white p-2 shadow-card ring-1 ring-line">
    <Skeleton className="aspect-4/3 w-full rounded-[1.1rem]" />
    <div className="space-y-2.5 px-2 pb-2 pt-3.5">
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-3 w-1/2" />
    </div>
  </div>
);

export const ListRowSkeleton = () => (
  <div className="flex items-center gap-4 rounded-3xl bg-white p-4 shadow-card ring-1 ring-line">
    <Skeleton className="h-16 w-16 shrink-0" />
    <div className="flex-1 space-y-2.5">
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-3 w-1/3" />
    </div>
  </div>
);

export default Skeleton;
