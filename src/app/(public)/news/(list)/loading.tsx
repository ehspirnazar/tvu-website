import { Skeleton } from "@/components/ui/misc";

export default function Loading() {
  return (
    <div className="container-page pb-16 pt-8 sm:pt-12" role="status" aria-label="در حال بارگذاری">
      <Skeleton className="h-4 w-28" />
      <div className="mt-8 space-y-3">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-11 w-72 max-w-full" />
        <Skeleton className="h-5 w-full max-w-lg" />
      </div>
      <div className="mt-10 space-y-5">
        <div className="flex max-w-xl gap-2">
          <Skeleton className="h-12 flex-1 rounded-lg" />
          <Skeleton className="h-12 w-24 rounded-lg" />
        </div>
        <div className="flex gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-24 rounded-full" />
          ))}
        </div>
      </div>
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="space-y-3 rounded-2xl border border-line bg-surface p-4">
            <Skeleton className="aspect-[16/10] w-full rounded-xl" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </div>
        ))}
      </div>
    </div>
  );
}
