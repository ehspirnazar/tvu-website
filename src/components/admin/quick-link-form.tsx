"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { Alert, Field, Input, Select, Textarea } from "@/components/ui/form";
import { Button, ButtonLink } from "@/components/ui/button";
import { ServiceIcon } from "@/components/layout/service-icon";
import { quickLinkSchema, type QuickLinkInput } from "@/lib/validations/taxonomy";
import { createQuickLinkAction, updateQuickLinkAction } from "@/lib/actions/taxonomy.actions";
import { QUICK_LINK_ICONS } from "@/models/enums";
import { QUICK_LINK_ICON_LABELS } from "./taxonomy-meta";

export function QuickLinkForm({
  mode,
  id,
  defaultValues,
}: {
  mode: "create" | "edit";
  id?: string;
  defaultValues: QuickLinkInput;
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<QuickLinkInput>({
    resolver: zodResolver(quickLinkSchema),
    defaultValues,
  });

  const icon = useWatch({ control, name: "icon" });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const res = mode === "create" ? await createQuickLinkAction(values) : await updateQuickLinkAction(id!, values);
    if (res.ok) {
      toast.success(res.message ?? "ذخیره شد.");
      router.push("/admin/quick-links");
      router.refresh();
      return;
    }
    if (res.fieldErrors) for (const [k, v] of Object.entries(res.fieldErrors)) setError(k as keyof QuickLinkInput, { message: v });
    setFormError(res.message ?? null);
    if (res.message) toast.error(res.message);
  });

  const e = (k: keyof QuickLinkInput) => errors[k]?.message as string | undefined;
  const a = (k: keyof QuickLinkInput) => (errors[k] ? { "aria-describedby": `${k}-error` } : {});

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-8 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        {formError && <Alert tone="danger">{formError}</Alert>}
        <Field label="عنوان لینک" htmlFor="title" error={e("title")} required>
          <Input id="title" invalid={!!errors.title} {...a("title")} {...register("title")} />
        </Field>
        <Field
          label="نشانی لینک"
          htmlFor="href"
          error={e("href")}
          hint="نشانی کامل و امن؛ دامنه (host) به‌صورت خودکار از همین نشانی استخراج و نمایش داده می‌شود."
          required
        >
          <Input
            id="href"
            type="url"
            dir="ltr"
            className="text-start"
            placeholder="https://example.tvu.ac.ir"
            invalid={!!errors.href}
            {...a("href")}
            {...register("href")}
          />
        </Field>
        <Field label="توضیح (اختیاری)" htmlFor="description" error={e("description")} hint="در کارت لینک در بخش خدمات و دسترسی سریع نمایش داده می‌شود (حداکثر ۵۰۰ کاراکتر).">
          <Textarea id="description" rows={3} invalid={!!errors.description} {...a("description")} {...register("description")} />
        </Field>
      </div>

      <aside className="space-y-6 lg:col-span-1">
        <div className="space-y-5 rounded-[var(--radius-card)] border border-line bg-surface p-5">
          <Field label="آیکون" htmlFor="icon" error={e("icon")} required>
            <Select id="icon" invalid={!!errors.icon} {...register("icon")}>
              {QUICK_LINK_ICONS.map((i) => (
                <option key={i} value={i}>
                  {QUICK_LINK_ICON_LABELS[i]}
                </option>
              ))}
            </Select>
          </Field>
          <div className="flex items-center gap-3 rounded-lg border border-line bg-sunken/60 p-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-console text-console-gold">
              <ServiceIcon name={icon} className="size-5" />
            </span>
            <span className="text-xs leading-6 text-soft">پیش‌نمایش آیکون در بخش خدمات و دسترسی سریع</span>
          </div>
          <Field label="ترتیب نمایش" htmlFor="order" error={e("order")} hint="عدد کمتر زودتر نمایش داده می‌شود." required>
            <Input
              id="order"
              type="number"
              min={0}
              max={9999}
              dir="ltr"
              className="text-start"
              invalid={!!errors.order}
              {...a("order")}
              {...register("order", { valueAsNumber: true })}
            />
          </Field>
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line p-3">
            <input id="isActive" type="checkbox" className="mt-1.5 size-4 accent-[var(--teal)]" {...register("isActive")} />
            <span>
              <span className="block text-sm font-bold">نمایش در سایت عمومی</span>
              <span className="block text-xs text-soft">در حالت غیرفعال، لینک در هدر، فوتر، منوی موبایل و بخش خدمات نمایش داده نمی‌شود.</span>
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line p-3">
            <input id="openInNewTab" type="checkbox" className="mt-1.5 size-4 accent-[var(--teal)]" {...register("openInNewTab")} />
            <span>
              <span className="block text-sm font-bold">باز شدن در زبانه جدید</span>
              <span className="block text-xs text-soft">لینک‌های بیرونی با <span dir="ltr">target=&quot;_blank&quot;</span> و <span dir="ltr">rel=&quot;noopener noreferrer&quot;</span> باز می‌شوند.</span>
            </span>
          </label>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button type="submit" size="lg" disabled={isSubmitting} className="flex-1">
            <Save className="size-5" aria-hidden="true" />
            {isSubmitting ? "در حال ذخیره…" : mode === "create" ? "ایجاد لینک سریع" : "ذخیره تغییرات"}
          </Button>
          <ButtonLink href="/admin/quick-links" variant="secondary" size="lg">
            انصراف
          </ButtonLink>
        </div>
      </aside>
    </form>
  );
}
