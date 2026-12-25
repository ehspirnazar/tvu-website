"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ImagePlus, Upload, X } from "lucide-react";
import { Alert } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { uploadMediaAction } from "@/lib/actions/media.actions";
import { MEDIA_ACCEPT, MAX_MEDIA_BYTES, formatBytes, middleTruncateFilename } from "@/lib/utils/media";
import { cn } from "@/lib/utils/cn";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

export function MediaUpload() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [pending, start] = useTransition();

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const clearSelection = () => {
    setFile(null);
    setPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return null;
    });
    if (inputRef.current) inputRef.current.value = "";
  };

  const selectFile = (next: File | null | undefined) => {
    if (!next) return;
    setError(null);
    if (next.size === 0) {
      setError("فایل انتخاب‌شده خالی است.");
      clearSelection();
      return;
    }
    if (next.size > MAX_MEDIA_BYTES) {
      setError("حجم فایل بیشتر از حد مجاز (۵ مگابایت) است.");
      clearSelection();
      return;
    }
    if (next.type && !ALLOWED.has(next.type)) {
      setError("فقط تصاویر JPEG، PNG و WebP مجاز هستند.");
      clearSelection();
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(next);
    setPreviewUrl(URL.createObjectURL(next));
  };

  const submit = () => {
    if (!file) {
      setError("فایل تصویری را انتخاب کنید.");
      return;
    }
    setError(null);
    const formData = new FormData();
    formData.append("file", file);
    start(async () => {
      const res = await uploadMediaAction(formData);
      if (res.ok) {
        toast.success(res.message ?? "تصویر با موفقیت بارگذاری شد.");
        clearSelection();
        router.refresh();
      } else {
        setError(res.message ?? "بارگذاری تصویر انجام نشد.");
      }
    });
  };

  return (
    <section
      aria-labelledby="media-upload-title"
      className="mb-8 rounded-[var(--radius-card)] border border-line bg-surface p-5 shadow-xs sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal-soft text-teal">
            <ImagePlus className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 id="media-upload-title" className="text-lg font-extrabold">
              بارگذاری تصویر تازه
            </h2>
            <p id="media-upload-hint" className="mt-0.5 text-sm leading-6 text-soft">
              فایل JPEG، PNG یا WebP تا حجم ۵ مگابایت؛ نوع فایل از روی محتوای واقعی آن بررسی می‌شود.
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-4">
          <Alert tone="danger">{error}</Alert>
        </div>
      )}

      <input
        ref={inputRef}
        id="media-file"
        name="file"
        type="file"
        accept={MEDIA_ACCEPT}
        className="sr-only"
        disabled={pending}
        aria-describedby="media-upload-hint"
        onChange={(e) => {
          selectFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {file && previewUrl ? (
        <div className="grid gap-4 rounded-xl border border-line bg-sunken/60 p-4 sm:grid-cols-[minmax(0,14rem)_1fr] sm:items-center">
          <div className="overflow-hidden rounded-lg border border-line bg-surface">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={previewUrl} alt="پیش‌نمایش فایل انتخاب‌شده" className="aspect-[16/10] w-full object-cover" />
          </div>
          <div className="min-w-0 space-y-4">
            <div className="min-w-0">
              <p className="truncate font-bold" title={file.name}>
                {middleTruncateFilename(file.name, 44)}
              </p>
              <p className="mt-1 text-sm text-soft">
                {formatBytes(file.size)}
                {file.type ? ` — ${file.type.replace("image/", "").toUpperCase()}` : ""}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={submit} disabled={pending}>
                <Upload className="size-4" aria-hidden="true" />
                {pending ? "در حال بارگذاری…" : "بارگذاری تصویر"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => inputRef.current?.click()}
                disabled={pending}
              >
                انتخاب فایل دیگر
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={clearSelection}
                disabled={pending}
                aria-label="انصراف از بارگذاری"
              >
                <X className="size-4" aria-hidden="true" />
                انصراف
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <label
          htmlFor="media-file"
          onDragOver={(e) => {
            e.preventDefault();
            if (!pending) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            if (!pending) selectFile(e.dataTransfer.files?.[0]);
          }}
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors focus-within:ring-2 focus-within:ring-ring/40",
            dragging ? "border-teal bg-teal-soft/60" : "border-line-strong/70 bg-sunken/40 hover:border-teal/60 hover:bg-teal-soft/30",
          )}
        >
          <span className="flex size-12 items-center justify-center rounded-2xl bg-surface text-teal shadow-xs">
            <Upload className="size-5" aria-hidden="true" />
          </span>
          <span className="block">
            <span className="block text-sm font-bold">
              تصویر را اینجا رها کنید یا <span className="text-teal underline decoration-teal/40 underline-offset-4">انتخاب فایل</span>
            </span>
            <span className="mt-1 block text-xs text-soft">JPEG، PNG یا WebP — حداکثر ۵ مگابایت</span>
          </span>
        </label>
      )}
    </section>
  );
}
