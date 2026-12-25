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
import { eventSchema, type EventInput } from "@/lib/validations/content";
import { createEntryAction, updateEntryAction } from "@/lib/actions/content.actions";
import { slugify } from "@/lib/utils/slug";
import { localInputToIso, toLocalInput } from "@/lib/utils/datetime";

const BUNDLED_IMAGES = ["news-forum", "news-ict", "news-registration", "news-factory", "news-call", "news-safety"].map((n) => `/images/${n}.svg`);

export function EventForm({
  mode,
  id,
  defaultValues,
  canPublish,
  notice,
}: {
  mode: "create" | "edit";
  id?: string;
  defaultValues: EventInput;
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
  } = useForm<EventInput>({
    resolver: zodResolver(eventSchema),
    defaultValues,
  });

  // مقادیر ISO از سرور به زمان محلی مرورگر تبدیل می‌شوند؛ در effect تا SSR/هیدریشن ناسازگار نشود.
  useEffect(() => {
    if (defaultValues.startAt) {
      setValue("startAt", toLocalInput(defaultValues.startAt), { shouldDirty: false, shouldValidate: false });
    }
    if (defaultValues.endAt) {
      setValue("endAt", toLocalInput(defaultValues.endAt), { shouldDirty: false, shouldValidate: false });
    }
  }, [defaultValues.startAt, defaultValues.endAt, setValue]);

  const image = useWatch({ control, name: "image" });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const payload: EventInput = {
      ...values,
      startAt: localInputToIso(values.startAt),
      endAt: localInputToIso(values.endAt),
    };
    const res = mode === "create" ? await createEntryAction("events", payload) : await updateEntryAction("events", id!, payload);
    if (res.ok) {
      toast.success(res.message ?? "ذخیره شد.");
      router.push("/admin/events");
      router.refresh();
      return;
    }
    if (res.fieldErrors) for (const [k, v] of Object.entries(res.fieldErrors)) setError(k as keyof EventInput, { message: v });
    setFormError(res.message ?? null);
    if (res.message) toast.error(res.message);
  });

  const titleReg = register("title", {
    onChange: (e) => {
      if (mode === "create" && !dirtyFields.slug) setValue("slug", slugify(e.target.value), { shouldValidate: false });
    },
  });

  const e = (k: keyof EventInput) => errors[k]?.message as string | undefined;
  const a = (k: keyof EventInput) => (errors[k] ? { "aria-describedby": `${k}-error` } : {});

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-8 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        {notice && <Alert tone="info">{notice}</Alert>}
        {formError && <Alert tone="danger">{formError}</Alert>}
        <Field label="عنوان رویداد" htmlFor="title" error={e("title")} required>
          <Input id="title" invalid={!!errors.title} {...a("title")} {...titleReg} />
        </Field>
        <Field label="شناسه نشانی (Slug)" htmlFor="slug" error={e("slug")} hint="بخشی از نشانی رویداد: /events/شناسه — حروف، عدد و خط تیره." required>
          <div className="flex gap-2">
            <Input id="slug" dir="ltr" className="text-start" invalid={!!errors.slug} {...a("slug")} {...register("slug")} />
            <Button type="button" variant="secondary" onClick={() => setValue("slug", slugify(getValues("title")), { shouldValidate: true, shouldDirty: true })} title="ساخت از عنوان">
              <Wand2 className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">ساخت از عنوان</span>
            </Button>
          </div>
        </Field>
        <Field label="خلاصه رویداد" htmlFor="summary" error={e("summary")} hint="در کارت‌ها و فهرست رویدادها نمایش داده می‌شود (حداکثر ۳۲۰ کاراکتر)." required>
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
                ariaLabel="متن کامل رویداد"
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
          <Field label="شروع رویداد" htmlFor="startAt" error={e("startAt")} required>
            <Input id="startAt" type="datetime-local" dir="ltr" className="text-start" invalid={!!errors.startAt} {...a("startAt")} {...register("startAt")} />
          </Field>
          <Field label="پایان رویداد (اختیاری)" htmlFor="endAt" error={e("endAt")}>
            <Input id="endAt" type="datetime-local" dir="ltr" className="text-start" invalid={!!errors.endAt} {...a("endAt")} {...register("endAt")} />
          </Field>
          <Field label="مکان (اختیاری)" htmlFor="location" error={e("location")}>
            <Input id="location" invalid={!!errors.location} {...a("location")} {...register("location")} />
          </Field>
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
            {isSubmitting ? "در حال ذخیره…" : mode === "create" ? "ایجاد رویداد" : "ذخیره تغییرات"}
          </Button>
          <ButtonLink href="/admin/events" variant="secondary" size="lg">انصراف</ButtonLink>
        </div>
      </aside>
    </form>
  );
}
