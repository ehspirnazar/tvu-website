"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Eye, Palette, Save } from "lucide-react";
import { Alert, Field, Input } from "@/components/ui/form";
import { Button, ButtonLink } from "@/components/ui/button";
import { MediaPicker } from "./media-picker";
import { appearanceSchema, type AppearanceInput } from "@/lib/validations/appearance";
import { updateAppearanceAction } from "@/lib/actions/appearance.actions";
import { PALETTE_META, SITE_PALETTES, SECTION_IMAGE_LABELS } from "@/lib/content/appearance";
import type { AppearanceMediaOption } from "@/services/admin-appearance.service";
import { cn } from "@/lib/utils/cn";

type SectionKey = keyof AppearanceInput["sectionImages"];

const SECTION_DESCRIPTIONS: Record<SectionKey, string> = {
  hero: "اگر انتخاب شود، به‌صورت تصویر پس‌زمینه‌ی ملایم در بخش هیروی صفحه اصلی نمایش داده می‌شود.",
  news: "در بالای بخش اخبار صفحه اصلی به‌صورت تصویر شاخص نمایش داده می‌شود.",
  fields: "در ستون معرفی بخش حوزه‌های آموزشی صفحه اصلی نمایش داده می‌شود.",
  services: "در بالای فهرست بخش خدمات و دسترسی سریع صفحه اصلی نمایش داده می‌شود.",
};

export function AppearanceForm({
  defaultValues,
  mediaOptions,
}: {
  defaultValues: AppearanceInput;
  mediaOptions: AppearanceMediaOption[];
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AppearanceInput>({
    resolver: zodResolver(appearanceSchema),
    defaultValues,
  });

  const siteName = useWatch({ control, name: "siteName" });
  const palette = useWatch({ control, name: "primaryPalette" });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const res = await updateAppearanceAction(values);
    if (res.ok) {
      toast.success(res.message ?? "تنظیمات نمای سایت ذخیره شد.");
      router.refresh();
      return;
    }
    if (res.fieldErrors) {
      for (const [k, v] of Object.entries(res.fieldErrors)) {
        setError(k as FieldPath<AppearanceInput>, { message: v });
      }
    }
    setFormError(res.message ?? null);
    if (res.message) toast.error(res.message);
  });

  const mediaField = (
    name: "logoMediaId" | "heroImageMediaId" | "defaultNewsImageMediaId",
    label: string,
    description: string,
  ) => (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <MediaPicker
          id={name}
          label={label}
          description={description}
          value={field.value}
          kind="id"
          options={mediaOptions}
          onChange={field.onChange}
          error={errors[name]?.message}
        />
      )}
    />
  );

  const sectionField = (key: SectionKey) => {
    const name = `sectionImages.${key}` as const;
    return (
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <MediaPicker
            id={`section-${key}`}
            label={SECTION_IMAGE_LABELS[key]}
            description={SECTION_DESCRIPTIONS[key]}
            value={field.value}
            kind="url"
            options={mediaOptions}
            onChange={field.onChange}
            error={errors.sectionImages?.[key]?.message}
          />
        )}
      />
    );
  };

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-8 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        {formError && <Alert tone="danger">{formError}</Alert>}

        <section aria-labelledby="appearance-identity" className="space-y-6 rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal-soft text-teal">
              <Palette className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="appearance-identity" className="text-lg font-extrabold">
                هویت و پالت رنگ
              </h2>
              <p className="mt-0.5 text-sm leading-6 text-soft">
                نام سایت در سربرگ، فوتر، عنوان صفحه‌ها و برندینگ نمایش داده می‌شود. پالت فقط روی بخش عمومی سایت اثر دارد.
              </p>
            </div>
          </div>

          <Field label="نام سایت" htmlFor="siteName" error={errors.siteName?.message} hint="حداکثر ۱۲۰ کاراکتر؛ متن ساده بدون HTML." required>
            <Input
              id="siteName"
              maxLength={120}
              invalid={!!errors.siteName}
              aria-describedby={errors.siteName ? "siteName-error" : "siteName-hint"}
              {...register("siteName")}
            />
          </Field>

          <fieldset>
            <legend className="mb-2 block text-sm font-semibold">
              پالت رنگ اصلی
              <span className="ms-1 text-danger" aria-hidden="true">*</span>
            </legend>
            <div className="grid gap-3 sm:grid-cols-3">
              {SITE_PALETTES.map((p) => {
                const meta = PALETTE_META[p];
                const active = palette === p;
                return (
                  <label
                    key={p}
                    htmlFor={`palette-${p}`}
                    className={cn(
                      "relative flex cursor-pointer flex-col gap-2 rounded-xl border p-3.5 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-surface",
                      active ? "border-brand bg-brand/5 shadow-xs" : "border-line hover:border-line-strong hover:bg-sunken/40",
                    )}
                  >
                    <input
                      id={`palette-${p}`}
                      type="radio"
                      value={p}
                      className="sr-only"
                      {...register("primaryPalette")}
                    />
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold">{meta.label}</span>
                      <span className="flex gap-1" aria-hidden="true">
                        {meta.swatches.map((c) => (
                          <span
                            key={c}
                            className="size-4 rounded-full border border-black/10"
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </span>
                    </span>
                    <span className="text-xs leading-6 text-soft">{meta.description}</span>
                    {active && (
                      <span className="text-[0.7rem] font-bold text-brand">پالت انتخاب‌شده</span>
                    )}
                  </label>
                );
              })}
            </div>
            {errors.primaryPalette?.message && (
              <p role="alert" className="mt-2 text-sm font-medium text-danger">
                {errors.primaryPalette.message}
              </p>
            )}
          </fieldset>
        </section>

        <section aria-labelledby="appearance-main-images" className="space-y-6 rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-6">
          <div>
            <h2 id="appearance-main-images" className="text-lg font-extrabold">
              لوگو و تصاویر اصلی
            </h2>
            <p className="mt-0.5 text-sm leading-6 text-soft">
              تصاویر فقط از کتابخانه رسانه انتخاب می‌شوند. حذف یک تصویر از این بخش، نمایش پیش‌فرض را برمی‌گرداند.
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              {mediaField(
                "logoMediaId",
                "لوگوی سایت",
                "در سربرگ و فوتر سایت نمایش داده می‌شود. اگر خالی بماند، نشان نمادین پیش‌فرض استفاده می‌شود.",
              )}
            </div>
            {mediaField(
              "heroImageMediaId",
              "تصویر اصلی هیرو",
              "جای طرح نمادین طاق و کتاب در کارت بخش هیرو صفحه اصلی را می‌گیرد.",
            )}
            {mediaField(
              "defaultNewsImageMediaId",
              "تصویر پیش‌فرض خبرها",
              "برای خبرهای بدون تصویر در صفحه اصلی، فهرست اخبار و صفحه خبر استفاده می‌شود.",
            )}
          </div>
        </section>

        <section aria-labelledby="appearance-section-images" className="space-y-6 rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-6">
          <div>
            <h2 id="appearance-section-images" className="text-lg font-extrabold">
              تصاویر بخش‌های صفحه اصلی
            </h2>
            <p className="mt-0.5 text-sm leading-6 text-soft">
              هر بخش می‌تواند یک تصویر شاخص اختیاری از کتابخانه رسانه داشته باشد؛ بخش‌های بدون تصویر دقیقاً مثل قبل نمایش داده می‌شوند.
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {sectionField("hero")}
            {sectionField("news")}
            {sectionField("fields")}
            {sectionField("services")}
          </div>
        </section>
      </div>

      <aside className="space-y-6">
        <div className="space-y-4 rounded-[var(--radius-card)] border border-line bg-surface p-5">
          <div className="flex items-center gap-2">
            <Eye className="size-4 text-teal" aria-hidden="true" />
            <h2 className="text-sm font-extrabold">پیش‌نمایش زنده</h2>
          </div>
          <div
            data-palette={palette}
            data-testid="palette-preview"
            className="space-y-4 rounded-xl border border-line bg-paper p-4"
          >
            <div>
              <p className="text-xs font-bold text-soft">نام سایت</p>
              <p className="mt-1 truncate text-base font-black text-ink" title={siteName || undefined}>
                {siteName || "—"}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-9 items-center rounded-lg bg-brand px-3.5 text-sm font-bold text-brand-fg shadow-xs">
                دکمه اصلی
              </span>
              <span className="inline-flex h-9 items-center rounded-lg border border-line bg-surface px-3.5 text-sm font-bold text-ink">
                دکمه فرعی
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              <span className="rounded-full border border-teal/25 bg-teal-soft px-2.5 py-0.5 text-teal">برچسب پیوند</span>
              <span className="rounded-full border border-amber/40 bg-amber/15 px-2.5 py-0.5 text-amber-ink">نشانه مهم</span>
            </div>
            <div className="on-dark rounded-lg bg-console px-3 py-2.5 text-console-fg">
              <span className="text-xs font-bold text-console-gold">نوار تیره خدمات</span>
              <span className="ms-2 text-xs text-console-accent">پیوند سامانه‌ها</span>
            </div>
            <p className="text-xs leading-6 text-soft">
              پالت «{PALETTE_META[palette].label}» — این پیش‌نمایش تا ذخیره روی سایت عمومی اعمال نمی‌شود.
            </p>
          </div>
        </div>

        <div className="space-y-3 rounded-[var(--radius-card)] border border-line bg-surface p-5">
          <Button type="submit" size="lg" disabled={isSubmitting} className="w-full">
            <Save className="size-5" aria-hidden="true" />
            {isSubmitting ? "در حال ذخیره…" : "ذخیره تغییرات"}
          </Button>
          <div className="flex flex-wrap gap-2">
            <ButtonLink href="/" external variant="secondary" className="flex-1">
              مشاهده سایت
            </ButtonLink>
            <ButtonLink href="/admin/dashboard" variant="ghost" className="flex-1">
              داشبورد
            </ButtonLink>
          </div>
          <p className="text-xs leading-6 text-soft">
            هر تغییر با عملیات «ویرایش تنظیمات» در گزارش فعالیت‌ها ثبت می‌شود و تا زمانی که تصویری در این صفحه استفاده شود، حذف آن از کتابخانه رسانه ممکن نیست.
          </p>
        </div>
      </aside>
    </form>
  );
}
