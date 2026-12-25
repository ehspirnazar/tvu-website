"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Save, Wand2 } from "lucide-react";
import { Alert, Field, Input, Select, Textarea } from "@/components/ui/form";
import { Button, ButtonLink } from "@/components/ui/button";
import { NewsImage } from "@/components/news/news-image";
import { RichTextEditor } from "./rich-text-editor";
import { announcementSchema, type AnnouncementInput } from "@/lib/validations/content";
import { createEntryAction, updateEntryAction } from "@/lib/actions/content.actions";
import { slugify } from "@/lib/utils/slug";
import { localInputToIso, toLocalInput } from "@/lib/utils/datetime";
import { ANNOUNCEMENT_PRIORITY_META } from "./content-status";
import { ANNOUNCEMENT_PRIORITIES } from "@/models/enums";

const BUNDLED_IMAGES = ["news-forum", "news-ict", "news-registration", "news-factory", "news-call", "news-safety"].map((n) => `/images/${n}.svg`);

export function AnnouncementForm({
  mode,
  id,
  defaultValues,
  canPublish,
  notice,
}: {
  mode: "create" | "edit";
  id?: string;
  defaultValues: AnnouncementInput;
  canPublish: boolean;
  notice?: string;
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,
    getValues,
    formState: { errors, isSubmitting, dirtyFields },
  } = useForm<AnnouncementInput>({
    resolver: zodResolver(announcementSchema),
    defaultValues,
  });

  // مقدار ISO از سرور به زمان محلی مرورگر تبدیل می‌شود؛ در effect تا SSR/هیدریشن ناسازگار نشود.
  useEffect(() => {
    if (defaultValues.expiresAt) {
      setValue("expiresAt", toLocalInput(defaultValues.expiresAt), { shouldDirty: false, shouldValidate: false });
    }
  }, [defaultValues.expiresAt, setValue]);

  const image = useWatch({ control, name: "image" });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const payload: AnnouncementInput = { ...values, expiresAt: localInputToIso(values.expiresAt) };
    const res = mode === "create" ? await createEntryAction("announcements", payload) : await updateEntryAction("announcements", id!, payload);
    if (res.ok) {
      toast.success(res.message ?? "ذخیره شد.");
      router.push("/admin/announcements");
      router.refresh();
      return;
    }
    if (res.fieldErrors) for (const [k, v] of Object.entries(res.fieldErrors)) setError(k as keyof AnnouncementInput, { message: v });
    setFormError(res.message ?? null);
    if (res.message) toast.error(res.message);
  });

  const titleReg = register("title", {
    onChange: (e) => {
      if (mode === "create" && !dirtyFields.slug) setValue("slug", slugify(e.target.value), { shouldValidate: false });
    },
  });

  const e = (k: keyof AnnouncementInput) => errors[k]?.message as string | undefined;
  const a = (k: keyof AnnouncementInput) => (errors[k] ? { "aria-describedby": `${k}-error` } : {});

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-8 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        {notice && <Alert tone="info">{notice}</Alert>}
        {formError && <Alert tone="danger">{formError}</Alert>}
        <Field label="عنوان اطلاعیه" htmlFor="title" error={e("title")} required>
          <Input id="title" invalid={!!errors.title} {...a("title")} {...titleReg} />
        </Field>
        <Field label="شناسه نشانی (Slug)" htmlFor="slug" error={e("slug")} hint="بخشی از نشانی اطلاعیه: /announcements/شناسه — حروف، عدد و خط تیره." required>
          <div className="flex gap-2">
            <Input id="slug" dir="ltr" className="text-start" invalid={!!errors.slug} {...a("slug")} {...register("slug")} />
            <Button type="button" variant="secondary" onClick={() => setValue("slug", slugify(getValues("title")), { shouldValidate: true, shouldDirty: true })} title="ساخت از عنوان">
              <Wand2 className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">ساخت از عنوان</span>
            </Button>
          </div>
        </Field>
        <Field label="خلاصه اطلاعیه" htmlFor="summary" error={e("summary")} hint="در کارت‌ها و فهرست اطلاعیه‌ها نمایش داده می‌شود (حداکثر ۳۲۰ کاراکتر)." required>
          <Textarea id="summary" rows={3} invalid={!!errors.summary} {...a("summary")} {...register("summary")} />
        </Field>
        <Field
          label="متن کامل"
          htmlFor="content"
          error={e("content")}
          hint="با ابزارهای بالای ویرایشگر متن را قالب‌بندی کنید: زیرعنوان، فهرست، پیوند و نقل‌قول. محتوا پیش از ذخیره در سرور پاک‌سازی امن می‌شود."
          required
        >
          <Controller
            control={control}
            name="content"
            render={({ field }) => (
              <RichTextEditor
                id="content"
                value={field.value ?? ""}
                onChange={field.onChange}
                onBlur={field.onBlur}
                invalid={!!errors.content}
                describedBy={errors.content ? "content-error" : undefined}
                ariaLabel="متن کامل اطلاعیه"
              />
            )}
          />
          <input type="hidden" {...register("contentFormat")} />
        </Field>
      </div>

      <aside className="space-y-6 lg:col-span-1">
        <div className="space-y-5 rounded-[var(--radius-card)] border border-line bg-surface p-5">
          <Field
            label="وضعیت انتشار"
            htmlFor="status"
            error={e("status")}
            hint={canPublish ? undefined : "نویسنده فقط می‌تواند پیش‌نویس ذخیره کند؛ انتشار پس از بررسی انجام می‌شود."}
            required
          >
            <Select id="status" invalid={!!errors.status} {...register("status")}>
              <option value="DRAFT">پیش‌نویس</option>
              {canPublish && <option value="PUBLISHED">منتشرشده</option>}
            </Select>
          </Field>
          <Field label="اولویت" htmlFor="priority" error={e("priority")} required>
            <Select id="priority" invalid={!!errors.priority} {...register("priority")}>
              {ANNOUNCEMENT_PRIORITIES.map((p) => (
                <option key={p} value={p}>{ANNOUNCEMENT_PRIORITY_META[p].label}</option>
              ))}
            </Select>
          </Field>
          <Field label="تاریخ انقضا (اختیاری)" htmlFor="expiresAt" error={e("expiresAt")} hint="پس از این زمان، اطلاعیه از سایت عمومی برداشته می‌شود.">
            <Input id="expiresAt" type="datetime-local" dir="ltr" className="text-start" invalid={!!errors.expiresAt} {...a("expiresAt")} {...register("expiresAt")} />
          </Field>
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line p-3">
            <input id="isPinned" type="checkbox" className="mt-1.5 size-4 accent-[var(--teal)]" {...register("isPinned")} />
            <span>
              <span className="block text-sm font-bold">اطلاعیه سنجاق‌شده</span>
              <span className="block text-xs text-soft">در بالای فهرست اطلاعیه‌ها نمایش داده می‌شود.</span>
            </span>
          </label>
        </div>

        <div className="space-y-4 rounded-[var(--radius-card)] border border-line bg-surface p-5">
          <Field label="تصویر شاخص" htmlFor="image" error={e("image")} hint="نشانی محلی (/images/… یا /api/media/…) یا https. خالی = بدون تصویر.">
            <Input id="image" list="bundled-images" dir="ltr" className="text-start" invalid={!!errors.image} {...a("image")} {...register("image")} />
            <datalist id="bundled-images">{BUNDLED_IMAGES.map((i) => <option key={i} value={i} />)}</datalist>
          </Field>
          <div className="overflow-hidden rounded-lg border border-line">
            <NewsImage src={image && !errors.image ? image : null} alt="پیش‌نمایش تصویر" className="aspect-[16/10] w-full" />
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button type="submit" size="lg" disabled={isSubmitting} className="flex-1">
            <Save className="size-5" aria-hidden="true" />
            {isSubmitting ? "در حال ذخیره…" : mode === "create" ? "ایجاد اطلاعیه" : "ذخیره تغییرات"}
          </Button>
          <ButtonLink href="/admin/announcements" variant="secondary" size="lg">انصراف</ButtonLink>
        </div>
      </aside>
    </form>
  );
}
