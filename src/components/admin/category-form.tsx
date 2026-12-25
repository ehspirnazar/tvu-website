"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Save, Wand2 } from "lucide-react";
import { Alert, Field, Input, Select, Textarea } from "@/components/ui/form";
import { Button, ButtonLink } from "@/components/ui/button";
import { NewsImage } from "@/components/news/news-image";
import { FieldIconView } from "@/components/home/field-icon";
import { educationCategorySchema, type EducationCategoryInput } from "@/lib/validations/taxonomy";
import { createCategoryAction, updateCategoryAction } from "@/lib/actions/taxonomy.actions";
import { slugify } from "@/lib/utils/slug";
import { EDUCATION_ICONS } from "@/models/enums";
import { EDUCATION_ICON_LABELS } from "./taxonomy-meta";

const BUNDLED_IMAGES = ["news-forum", "news-ict", "news-registration", "news-factory", "news-call", "news-safety"].map(
  (n) => `/images/${n}.svg`,
);

export function CategoryForm({
  mode,
  id,
  defaultValues,
}: {
  mode: "create" | "edit";
  id?: string;
  defaultValues: EducationCategoryInput;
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
  } = useForm<EducationCategoryInput>({
    resolver: zodResolver(educationCategorySchema),
    defaultValues,
  });

  const image = useWatch({ control, name: "image" });
  const icon = useWatch({ control, name: "icon" });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const res =
      mode === "create" ? await createCategoryAction(values) : await updateCategoryAction(id!, values);
    if (res.ok) {
      toast.success(res.message ?? "ذخیره شد.");
      router.push("/admin/categories");
      router.refresh();
      return;
    }
    if (res.fieldErrors) for (const [k, v] of Object.entries(res.fieldErrors)) setError(k as keyof EducationCategoryInput, { message: v });
    setFormError(res.message ?? null);
    if (res.message) toast.error(res.message);
  });

  const titleReg = register("title", {
    onChange: (e) => {
      if (mode === "create" && !dirtyFields.slug) setValue("slug", slugify(e.target.value), { shouldValidate: false });
    },
  });

  const e = (k: keyof EducationCategoryInput) => errors[k]?.message as string | undefined;
  const a = (k: keyof EducationCategoryInput) => (errors[k] ? { "aria-describedby": `${k}-error` } : {});

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-8 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        {formError && <Alert tone="danger">{formError}</Alert>}
        <Field label="عنوان حوزه" htmlFor="title" error={e("title")} required>
          <Input id="title" invalid={!!errors.title} {...a("title")} {...titleReg} />
        </Field>
        <Field label="شناسه نشانی (Slug)" htmlFor="slug" error={e("slug")} hint="بخشی از نشانی حوزه: /fields/شناسه — حروف، عدد و خط تیره." required>
          <div className="flex gap-2">
            <Input id="slug" dir="ltr" className="text-start" invalid={!!errors.slug} {...a("slug")} {...register("slug")} />
            <Button
              type="button"
              variant="secondary"
              onClick={() => setValue("slug", slugify(getValues("title")), { shouldValidate: true, shouldDirty: true })}
              title="ساخت از عنوان"
            >
              <Wand2 className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">ساخت از عنوان</span>
            </Button>
          </div>
        </Field>
        <Field label="خلاصه" htmlFor="summary" error={e("summary")} hint="در فهرست حوزه‌های صفحه اصلی نمایش داده می‌شود (حداکثر ۳۲۰ کاراکتر)." required>
          <Textarea id="summary" rows={2} invalid={!!errors.summary} {...a("summary")} {...register("summary")} />
        </Field>
        <Field label="توضیحات" htmlFor="description" error={e("description")} hint="متن معرفی حوزه در صفحه اختصاصی آن؛ متن ساده (بدون HTML)." required>
          <Textarea id="description" rows={5} invalid={!!errors.description} {...a("description")} {...register("description")} />
        </Field>
        <Field
          label="مهارت‌ها"
          htmlFor="skills"
          error={e("skills")}
          hint="هر مهارت را در یک خط جداگانه بنویسید؛ جداکردن با ویرگول هم پذیرفته است."
        >
          <Textarea id="skills" rows={6} invalid={!!errors.skills} {...a("skills")} {...register("skills")} />
        </Field>
      </div>

      <aside className="space-y-6 lg:col-span-1">
        <div className="space-y-5 rounded-[var(--radius-card)] border border-line bg-surface p-5">
          <Field label="آیکون" htmlFor="icon" error={e("icon")} required>
            <Select id="icon" invalid={!!errors.icon} {...register("icon")}>
              {EDUCATION_ICONS.map((i) => (
                <option key={i} value={i}>
                  {EDUCATION_ICON_LABELS[i]}
                </option>
              ))}
            </Select>
          </Field>
          <div className="flex items-center gap-3 rounded-lg border border-line bg-sunken/60 p-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand text-brand-fg">
              <FieldIconView name={icon} className="size-5" />
            </span>
            <span className="text-xs leading-6 text-soft">پیش‌نمایش آیکون در فهرست حوزه‌های آموزشی</span>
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
              <span className="block text-xs text-soft">در حالت غیرفعال، حوزه در صفحه اصلی و نشانی اختصاصی نمایش داده نمی‌شود.</span>
            </span>
          </label>
        </div>

        <div className="space-y-4 rounded-[var(--radius-card)] border border-line bg-surface p-5">
          <Field label="تصویر شاخص (اختیاری)" htmlFor="image" error={e("image")} hint="نشانی محلی (/images/… یا /api/media/…) یا https. خالی = بدون تصویر.">
            <Input id="image" list="category-bundled-images" dir="ltr" className="text-start" invalid={!!errors.image} {...a("image")} {...register("image")} />
            <datalist id="category-bundled-images">
              {BUNDLED_IMAGES.map((i) => (
                <option key={i} value={i} />
              ))}
            </datalist>
          </Field>
          <div className="overflow-hidden rounded-lg border border-line">
            <NewsImage src={image && !errors.image ? image : null} alt="پیش‌نمایش تصویر" className="aspect-[16/10] w-full" />
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button type="submit" size="lg" disabled={isSubmitting} className="flex-1">
            <Save className="size-5" aria-hidden="true" />
            {isSubmitting ? "در حال ذخیره…" : mode === "create" ? "ایجاد حوزه آموزشی" : "ذخیره تغییرات"}
          </Button>
          <ButtonLink href="/admin/categories" variant="secondary" size="lg">
            انصراف
          </ButtonLink>
        </div>
      </aside>
    </form>
  );
}
