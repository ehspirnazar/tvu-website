import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowUpLeft, Check } from "lucide-react";
import { Breadcrumb } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { FieldIconView } from "@/components/home/field-icon";
import { SectionHeading } from "@/components/home/section-heading";
import { NewsImage } from "@/components/news/news-image";
import { SITE } from "@/content/site";
import { getPublicFieldBySlug, getPublicFields } from "@/services/public-content.service";
import { toFa } from "@/lib/utils/persian";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const field = await getPublicFieldBySlug((await params).slug);
  return field
    ? { title: field.title, description: field.summary, alternates: { canonical: `/fields/${field.slug}` } }
    : { title: "حوزه پیدا نشد", robots: { index: false } };
}

export default async function FieldPage({ params }: Props) {
  const field = await getPublicFieldBySlug((await params).slug);
  if (!field) notFound();
  const fields = await getPublicFields();
  const index = Math.max(0, fields.findIndex((f) => f.slug === field.slug));

  return (
    <div className="container-page pb-16 pt-8 sm:pb-20 sm:pt-12">
      <Breadcrumb
        items={[
          { label: "خانه", href: "/" },
          { label: "حوزه‌های آموزشی", href: "/#fields" },
          { label: field.title },
        ]}
      />

      <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="space-y-10 lg:col-span-8">
          <header className="bg-hero-wash relative overflow-hidden rounded-3xl border border-line bg-surface p-7 shadow-card sm:p-10">
            <div className="flex items-start justify-between gap-4">
              <span className="flex size-16 items-center justify-center rounded-2xl bg-brand text-brand-fg shadow-xs">
                <FieldIconView name={field.icon} className="size-8" />
              </span>
              <span className="rounded-full border border-line bg-surface/80 px-3 py-1 text-xs font-bold text-soft backdrop-blur">
                حوزه {toFa(index + 1).padStart(2, "۰")} از {toFa(fields.length).padStart(2, "۰")}
              </span>
            </div>

            <p className="type-eyebrow mb-3 mt-7">حوزه‌های آموزشی و مهارتی</p>
            <h1 className="type-h1">{field.title}</h1>
            <p className="mt-4 text-lg font-semibold leading-9 text-ink">{field.summary}</p>
            <p className="mt-2 max-w-2xl leading-9 text-soft">{field.description}</p>
            {field.image && (
              <div className="mt-7 overflow-hidden rounded-2xl border border-line">
                <NewsImage src={field.image} alt={`تصویر حوزه ${field.title}`} className="aspect-[16/7] w-full" />
              </div>
            )}
          </header>

          <section aria-labelledby="field-skills-title">
            <SectionHeading
              id="field-skills-title"
              title="مهارت‌های نمونه در این حوزه"
              dimension={`${toFa(field.skills.length)} مهارت`}
              className="mb-6"
            />
            {field.skills.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-line bg-surface p-6 text-sm leading-8 text-soft">
                مهارتی برای این حوزه ثبت نشده است.
              </p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {field.skills.map((s) => (
                  <li
                    key={s}
                    className="flex items-center gap-3.5 rounded-2xl border border-line bg-surface px-5 py-4 font-semibold transition-colors hover:border-line-strong"
                  >
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-teal-soft text-teal">
                      <Check className="size-4" aria-hidden="true" />
                    </span>
                    {s}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="h-fit space-y-5 rounded-3xl border border-line bg-surface p-6 shadow-card sm:p-7 lg:sticky lg:top-32 lg:col-span-4">
          <p className="type-eyebrow">راهنمای انتخاب رشته</p>
          <h2 className="text-xl font-extrabold">فهرست رسمی رشته‌ها</h2>
          <p className="text-sm leading-7 text-soft">
            این صفحه معرفی کلی حوزه است. برای رشته‌ها، آموزشکده‌ها و شرایط پذیرش رسمی به وب‌سایت دانشگاه مراجعه کنید.
          </p>
          <div className="flex flex-col gap-2.5 pt-1">
            <ButtonLink href={SITE.officialUrl} external className="w-full">
              وب‌سایت رسمی دانشگاه
              <ArrowUpLeft className="size-4" aria-hidden="true" />
            </ButtonLink>
            <ButtonLink href="/#fields" variant="secondary" className="w-full">
              همه حوزه‌های آموزشی
            </ButtonLink>
          </div>
        </aside>
      </div>
    </div>
  );
}
