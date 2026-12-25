import type { Metadata } from "next";
import { ImageIcon, Search } from "lucide-react";
import { PageTitle } from "@/components/admin/page-title";
import { DemoUnavailable } from "@/components/admin/demo-unavailable";
import { PermissionDenied } from "@/components/admin/permission-denied";
import { MediaUpload } from "@/components/admin/media-upload";
import { MediaCard } from "@/components/admin/media-card";
import { EmptyState } from "@/components/ui/misc";
import { Button, ButtonLink } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { requireAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/permissions";
import { MEDIA_PAGE_SIZE, listAdminMedia } from "@/services/admin-media.service";
import { first, pageCount, parsePage } from "@/lib/utils/pagination";
import { toFa } from "@/lib/utils/persian";
import { MEDIA_MIME_LABELS } from "@/lib/utils/media";
import { MEDIA_MIME_TYPES } from "@/models/enums";
import { isDemoMode } from "@/lib/env";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "کتابخانه رسانه" };

export default async function MediaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (isDemoMode()) return <DemoUnavailable title="کتابخانه رسانه" />;
  const admin = await requireAdmin();
  if (!hasPermission(admin, "MANAGE_MEDIA")) {
    return (
      <PermissionDenied
        title="کتابخانه رسانه"
        message="شما اجازه مدیریت رسانه را ندارید. برای دریافت مجوز «مدیریت رسانه» با مدیر ارشد هماهنگ کنید."
      />
    );
  }

  const sp = await searchParams;
  const q = first(sp.q)?.trim() ?? "";
  const rawMime = first(sp.mime);
  const mime = MEDIA_MIME_TYPES.find((m) => m === rawMime);
  const page = parsePage(sp.page);
  const { items, total } = await listAdminMedia({ q: q || undefined, mime, page });
  const totalPages = pageCount(total, MEDIA_PAGE_SIZE);
  const hasFilter = Boolean(q || mime);

  return (
    <>
      <PageTitle
        title="کتابخانه رسانه"
        description="بارگذاری و مدیریت تصاویر سایت برای خبرها، اطلاعیه‌ها، رویدادها، حوزه‌های آموزشی و بخش‌های ظاهری."
      />

      <MediaUpload />

      <form role="search" className="mb-4 flex flex-wrap items-center gap-3">
        <label htmlFor="q" className="sr-only">
          جست‌وجو در نام تصاویر
        </label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={q}
          placeholder="جست‌وجو در نام فایل…"
          className="h-11 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3.5 focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30 sm:min-w-64"
        />
        <label htmlFor="mime" className="sr-only">
          نوع تصویر
        </label>
        <select
          id="mime"
          name="mime"
          defaultValue={mime ?? ""}
          className="h-11 rounded-lg border border-line bg-surface px-3 focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30"
        >
          <option value="">همه نوع‌ها</option>
          {MEDIA_MIME_TYPES.map((m) => (
            <option key={m} value={m}>
              {MEDIA_MIME_LABELS[m]}
            </option>
          ))}
        </select>
        <Button type="submit">
          <Search className="size-4" aria-hidden="true" />
          اعمال
        </Button>
        {hasFilter && (
          <ButtonLink href="/admin/media" variant="ghost">
            پاک کردن
          </ButtonLink>
        )}
        <p aria-live="polite" className="ms-auto flex items-center gap-1.5 text-sm text-soft">
          <ImageIcon className="size-4" aria-hidden="true" />
          {toFa(total)} تصویر{hasFilter ? " مطابق فیلتر" : ""}
        </p>
      </form>

      {items.length === 0 ? (
        <EmptyState
          title={hasFilter ? "تصویری با این فیلتر پیدا نشد" : "هنوز تصویری بارگذاری نشده است"}
          description={
            hasFilter
              ? "عبارت جست‌وجو یا نوع فایل را تغییر دهید."
              : "از بخش «بارگذاری تصویر تازه» در بالای همین صفحه اولین تصویر را اضافه کنید."
          }
          action={
            hasFilter ? (
              <ButtonLink href="/admin/media" variant="secondary">
                پاک کردن فیلترها
              </ButtonLink>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <MediaCard
              key={item.id}
              item={{
                id: item.id,
                url: item.url,
                originalName: item.originalName,
                mimeType: item.mimeType,
                size: item.size,
                width: item.width,
                height: item.height,
                createdAt: item.createdAt.toISOString(),
                uploadedBy: item.uploadedBy,
                usage: item.usage,
              }}
            />
          ))}
        </div>
      )}

      <div className="mt-8">
        <Pagination
          base="/admin/media"
          params={{ q: q || undefined, mime }}
          page={page}
          totalPages={totalPages}
        />
      </div>
    </>
  );
}
