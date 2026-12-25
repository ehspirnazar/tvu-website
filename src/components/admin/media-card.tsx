"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Copy, Eye, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { deleteMediaAction } from "@/lib/actions/media.actions";
import { formatJalaliDate, toFa } from "@/lib/utils/persian";
import { formatBytes, MEDIA_MIME_LABELS, middleTruncateFilename } from "@/lib/utils/media";
import type { MediaMimeType } from "@/models/enums";

export type MediaCardItem = {
  id: string;
  url: string;
  originalName: string;
  mimeType: MediaMimeType;
  size: number;
  width: number | null;
  height: number | null;
  createdAt: string;
  uploadedBy: { username: string };
  usage: {
    total: number;
    items: Array<{ key: string; label: string; count: number }>;
  };
};

async function writeClipboard(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand("copy");
  document.body.removeChild(area);
  if (!ok) throw new Error("clipboard unavailable");
}

export function MediaCard({ item }: { item: MediaCardItem }) {
  const router = useRouter();
  const [previewOpen, setPreviewOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const inUse = item.usage.total > 0;
  const usageSummary = item.usage.items.map((u) => `${u.label} (${toFa(u.count)})`).join("، ");
  const dimensions = item.width && item.height ? `${toFa(item.width)}×${toFa(item.height)} پیکسل` : "ابعاد نامشخص";

  const copyUrl = async () => {
    try {
      await writeClipboard(item.url);
      setCopied(true);
      toast.success("نشانی تصویر کپی شد.");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("کپی نشانی ممکن نشد؛ نشانی را از پنجره پیش‌نمایش بردارید.");
    }
  };

  const confirmDelete = () =>
    start(async () => {
      const res = await deleteMediaAction(item.id);
      if (res.ok) {
        toast.success(res.message ?? "تصویر حذف شد.");
        setDeleteOpen(false);
        setPreviewOpen(false);
        router.refresh();
      } else {
        toast.error(res.message ?? "حذف تصویر انجام نشد.");
      }
    });

  return (
    <>
      <article
        data-testid="media-card"
        data-media-id={item.id}
        className="group flex min-w-0 flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface shadow-xs transition-[border-color,box-shadow] duration-200 hover:border-line-strong hover:shadow-card"
      >
        <div className="relative overflow-hidden bg-sunken">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            aria-label={`پیش‌نمایش تصویر «${item.originalName}»`}
            className="block aspect-[4/3] w-full cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.url}
              alt=""
              loading="lazy"
              decoding="async"
              className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.025] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            />
          </button>
          <span className="pointer-events-none absolute end-3 top-3 rounded-full border border-line/70 bg-surface/95 px-2.5 py-0.5 text-[0.68rem] font-bold text-ink shadow-xs backdrop-blur-sm">
            {MEDIA_MIME_LABELS[item.mimeType]}
          </span>
        </div>

        <div className="flex flex-1 flex-col gap-3 p-4">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold" title={item.originalName}>
              {middleTruncateFilename(item.originalName, 38)}
            </h2>
            <p className="mt-1 text-xs text-soft">
              {dimensions} — {formatBytes(item.size)}
            </p>
          </div>

          <div className="min-w-0 space-y-1">
            {inUse ? (
              <span title={usageSummary}>
                <Badge tone="amber">در استفاده: {toFa(item.usage.total)} مورد</Badge>
              </span>
            ) : (
              <Badge tone="neutral">استفاده‌نشده</Badge>
            )}
            {inUse && (
              <p className="truncate text-xs leading-6 text-soft" title={usageSummary}>
                {usageSummary}
              </p>
            )}
          </div>

          <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs text-soft">
            <span className="truncate" title={item.uploadedBy.username}>
              بارگذارنده: <bdi className="font-semibold text-ink">{item.uploadedBy.username}</bdi>
            </span>
            <span className="whitespace-nowrap">{formatJalaliDate(item.createdAt, true)}</span>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setPreviewOpen(true)}
            >
              <Eye className="size-4" aria-hidden="true" />
              پیش‌نمایش
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={copyUrl}
              aria-label={`کپی نشانی تصویر «${item.originalName}»`}
            >
              {copied ? <Check className="size-4 text-success" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
              {copied ? "کپی شد" : "کپی نشانی"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setDeleteOpen(true)}
              disabled={inUse}
              title={inUse ? "این تصویر در حال استفاده است و قابل حذف نیست." : undefined}
              aria-label={`حذف تصویر «${item.originalName}»`}
              className="ms-auto text-danger hover:bg-danger-soft"
            >
              <Trash2 className="size-4" aria-hidden="true" />
              حذف
            </Button>
          </div>
          {inUse && (
            <p className="text-xs leading-6 text-amber-ink">
              تا زمانی که این تصویر در محتوا یا تنظیمات استفاده می‌شود، حذف آن ممکن نیست.
            </p>
          )}
        </div>
      </article>

      <Modal open={previewOpen} onClose={() => !pending && setPreviewOpen(false)} title="پیش‌نمایش تصویر" wide>
        <div className="space-y-5">
          <div className="overflow-hidden rounded-xl border border-line bg-sunken">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.url}
              alt={`پیش‌نمایش تصویر «${item.originalName}»`}
              className="mx-auto max-h-[52vh] w-auto max-w-full object-contain"
            />
          </div>
          <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div className="min-w-0 rounded-lg bg-sunken/60 px-3 py-2">
              <dt className="text-xs text-soft">نام فایل</dt>
              <dd className="mt-0.5 break-all font-semibold">{item.originalName}</dd>
            </div>
            <div className="rounded-lg bg-sunken/60 px-3 py-2">
              <dt className="text-xs text-soft">نوع و حجم</dt>
              <dd className="mt-0.5 font-semibold">
                {MEDIA_MIME_LABELS[item.mimeType]} — {formatBytes(item.size)}
              </dd>
            </div>
            <div className="rounded-lg bg-sunken/60 px-3 py-2">
              <dt className="text-xs text-soft">ابعاد</dt>
              <dd className="mt-0.5 font-semibold">{dimensions}</dd>
            </div>
            <div className="rounded-lg bg-sunken/60 px-3 py-2">
              <dt className="text-xs text-soft">بارگذارنده و تاریخ</dt>
              <dd className="mt-0.5 font-semibold">
                <bdi>{item.uploadedBy.username}</bdi> — {formatJalaliDate(item.createdAt, true)}
              </dd>
            </div>
            <div className="rounded-lg bg-sunken/60 px-3 py-2 sm:col-span-2">
              <dt className="text-xs text-soft">وضعیت استفاده</dt>
              <dd className="mt-0.5 font-semibold">
                {inUse ? `در ${toFa(item.usage.total)} مورد استفاده شده: ${usageSummary}` : "در هیچ محتوا یا تنظیماتی استفاده نشده است."}
              </dd>
            </div>
            <div className="rounded-lg bg-sunken/60 px-3 py-2 sm:col-span-2">
              <dt className="text-xs text-soft">نشانی تصویر</dt>
              <dd className="mt-1">
                <code dir="ltr" data-testid="media-url" className="block break-all rounded-md border border-line bg-surface px-2.5 py-1.5 text-start text-xs leading-6 text-ink">
                  {item.url}
                </code>
              </dd>
            </div>
          </dl>
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="secondary" onClick={copyUrl}>
              {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
              {copied ? "کپی شد" : "کپی نشانی"}
            </Button>
            <Button type="button" variant="secondary" onClick={() => setPreviewOpen(false)}>
              بستن
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={deleteOpen} onClose={() => !pending && setDeleteOpen(false)} title="حذف تصویر">
        <p className="leading-8 text-soft">
          آیا از حذف «<bdi className="font-bold text-ink">{item.originalName}</bdi>» مطمئن هستید؟ تصویر از کتابخانه و
          فضای ذخیره‌سازی حذف می‌شود و نشانی آن دیگر در دسترس نخواهد بود؛ سابقه این کار در گزارش فعالیت‌ها باقی می‌ماند.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => setDeleteOpen(false)} disabled={pending}>
            انصراف
          </Button>
          <Button type="button" variant="danger" onClick={confirmDelete} disabled={pending}>
            {pending ? "در حال حذف…" : "بله، حذف شود"}
          </Button>
        </div>
      </Modal>
    </>
  );
}
