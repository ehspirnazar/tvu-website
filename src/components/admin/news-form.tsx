"use client";

import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Save, Wand2 } from "lucide-react";
import { Alert, Field, Input, Select, Textarea } from "@/components/ui/form";
import { Button, ButtonLink } from "@/components/ui/button";
import { NewsImage } from "@/components/news/news-image";
import { RichTextEditor } from "./rich-text-editor";
import { newsSchema, type NewsInput } from "@/lib/validations/news";
import { createNewsAction, updateNewsAction } from "@/lib/actions/news.actions";
import { slugify } from "@/lib/utils/slug";
import { useState } from "react";

const BUNDLED_IMAGES = ["news-forum", "news-ict", "news-registration", "news-factory", "news-call", "news-safety"].map((n) => `/images/${n}.svg`);

export function NewsForm({
  mode,
  id,
  categories,
  defaultValues,
  canPublish,
  notice,
}: {
  mode: "create" | "edit";
  id?: string;
  categories: Array<{ id: string; name: string }>;
  defaultValues: NewsInput;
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
  } = useForm<NewsInput>({ resolver: zodResolver(newsSchema), defaultValues });

  const image = useWatch({ control, name: "image" });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const res = mode === "create" ? await createNewsAction(values) : await updateNewsAction(id!, values);
    if (res.ok) {
      toast.success(res.message ?? "ذخیره شد.");
      router.push("/admin/news");
      router.refresh();
      return;
    }
    if (res.fieldErrors) for (const [k, v] of Object.entries(res.fieldErrors)) setError(k as keyof NewsInput, { message: v });
    setFormError(res.message ?? null);
    if (res.message) toast.error(res.message);
  });

  const titleReg = register("title", {
    onChange: (e) => {
      if (mode === "create" && !dirtyFields.slug) setValue("slug", slugify(e.target.value), { shouldValidate: false });
    },
  });

  const e = (k: keyof NewsInput) => errors[k]?.message as string | undefined;
  const a = (k: keyof NewsInput) => (errors[k] ? { "aria-describedby": `${k}-error` } : {});

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-8 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        {notice && <Alert tone="info">{notice}</Alert>}
        {formError && <Alert tone="danger">{formError}</Alert>}
        <Field label="عنوان خبر" htmlFor="title" error={e("title")} required>
          <Input id="title" invalid={!!errors.title} {...a("title")} {...titleReg} />
        </Field>
        <Field label="شناسه نشانی (Slug)" htmlFor="slug" error={e("slug")} hint="بخشی از نشانی خبر: /news/شناسه — حروف، عدد و خط تیره." required>
          <div className="flex gap-2">
            <Input id="slug" dir="ltr" className="text-start" invalid={!!errors.slug} {...a("slug")} {...register("slug")} />
            <Button type="button" variant="secondary" onClick={() => setValue("slug", slugify(getValues("title")), { shouldValidate: true, shouldDirty: true })} title="ساخت از عنوان">
              <Wand2 className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">ساخت از عنوان</span>
            </Button>
          </div>
        </Field>
        <Field label="خلاصه خبر" htmlFor="excerpt" error={e("excerpt")} hint="در کارت‌های خبر و نتایج جست‌وجو نمایش داده می‌شود (حداکثر ۳۲۰ کاراکتر)." required>
          <Textarea id="excerpt" rows={3} invalid={!!errors.excerpt} {...a("excerpt")} {...register("excerpt")} />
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
                ariaLabel="متن کامل خبر"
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
          <Field label="دسته‌بندی" htmlFor="categoryId" error={e("categoryId")} required>
            <Select id="categoryId" invalid={!!errors.categoryId} {...register("categoryId")}>
              <option value="">انتخاب کنید…</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="منتشرکننده" htmlFor="publisher" error={e("publisher")} required>
            <Input id="publisher" invalid={!!errors.publisher} {...a("publisher")} {...register("publisher")} />
          </Field>
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line p-3">
            <input type="checkbox" className="mt-1.5 size-4 accent-[var(--teal)]" {...register("isFeatured")} />
            <span>
              <span className="block text-sm font-bold">خبر ویژه</span>
              <span className="block text-xs text-soft">در صفحه اصلی بزرگ‌تر و برجسته نمایش داده می‌شود.</span>
            </span>
          </label>
        </div>

        <div className="space-y-4 rounded-[var(--radius-card)] border border-line bg-surface p-5">
          <Field label="تصویر شاخص" htmlFor="image" error={e("image")} hint="نشانی محلی (/images/…) یا https. خالی = بدون تصویر.">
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
            {isSubmitting ? "در حال ذخیره…" : mode === "create" ? "ایجاد خبر" : "ذخیره تغییرات"}
          </Button>
          <ButtonLink href="/admin/news" variant="secondary" size="lg">انصراف</ButtonLink>
        </div>
      </aside>
    </form>
  );
}
