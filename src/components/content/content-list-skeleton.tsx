import { Skeleton } from "@/components/ui/misc";

/** اسکلت بارگذاری فهرست اطلاعیه‌ها و رویدادها، هم‌ساخت با کارت‌های عمومی. */
export function ContentListSkeleton() {
  return (
    <div className="container-page pb-16 pt-8 sm:pb-20 sm:pt-12" role="status" aria-label="در حال بارگذاری">
      <Skeleton className="h-4 w-28" />
      <div className="mt-7 space-y-3">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-11 w-52 max-w-full" />
        <Skeleton className="h-5 w-full max-w-lg" />
      </div>
      <div className="mt-9 flex max-w-xl gap-2">
        <Skeleton className="h-12 flex-1 rounded-lg" />
        <Skeleton className="h-12 w-24 rounded-lg" />
      </div>
      <div className="mt-8 border-b border-line pb-3">
        <Skeleton className="h-4 w-32" />
      </div>
      <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="space-y-3 rounded-2xl border border-line bg-surface p-5">
            <Skeleton className="aspect-[16/8] w-full rounded-xl" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </div>
        ))}
      </div>
    </div>
  );
}
