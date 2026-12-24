import { Skeleton } from "@/components/ui/misc";

export default function Loading() {
  return (
    <div role="status" aria-label="در حال بارگذاری">
      <div className="border-b border-line">
        <div className="container-page grid items-center gap-10 py-14 lg:grid-cols-12 lg:py-20">
          <div className="space-y-5 lg:col-span-7">
            <Skeleton className="h-7 w-52 rounded-full" />
            <Skeleton className="h-14 w-full max-w-xl" />
            <Skeleton className="h-14 w-4/5 max-w-lg" />
            <Skeleton className="h-5 w-full max-w-lg" />
            <div className="flex max-w-md gap-3 pt-2">
              <Skeleton className="h-13 flex-1 rounded-lg" />
              <Skeleton className="h-13 flex-1 rounded-lg" />
            </div>
          </div>
          <div className="lg:col-span-5">
            <Skeleton className="aspect-[5/4] w-full rounded-3xl" />
          </div>
        </div>
      </div>
      <div className="container-page space-y-6 py-20">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-9 w-64" />
        <div className="grid gap-6 lg:grid-cols-12">
          <Skeleton className="aspect-[16/10] w-full rounded-2xl lg:col-span-7" />
          <div className="space-y-4 lg:col-span-5">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
