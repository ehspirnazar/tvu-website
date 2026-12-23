import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowUpLeft, Check } from "lucide-react";
import { Breadcrumb } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { FieldIconView } from "@/components/home/field-icon";
import { FIELDS, getField } from "@/content/fields";
import { SITE } from "@/content/site";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return FIELDS.map((f) => ({ slug: f.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const field = getField((await params).slug);
  return field
    ? { title: field.title, description: field.summary }
    : { title: "حوزه پیدا نشد" };
}

export default async function FieldPage({ params }: Props) {
  const field = getField((await params).slug);
  if (!field) notFound();
  return (
    <>
      <div className="container-page py-10 sm:py-14">
        <Breadcrumb
          items={[
            { label: "خانه", href: "/" },
            { label: "حوزه‌های آموزشی", href: "/#fields" },
            { label: field.title },
          ]}
        />
        <div className="mt-8 grid gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <span className="flex size-16 items-center justify-center rounded-2xl bg-teal text-brand-fg">
              <FieldIconView name={field.icon} className="size-8" />
            </span>
            <h1 className="text-4xl font-black leading-[1.5]">{field.title}</h1>
            <p className="text-lg leading-9 text-soft">{field.description}</p>
            <h2 className="pt-4 text-xl font-extrabold">
              مهارت‌های نمونه در این حوزه
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {field.skills.map((s) => (
                <li
                  key={s}
                  className="flex items-center gap-3 rounded-lg border border-line bg-surface px-4 py-3 font-semibold"
                >
                  <Check className="size-5 text-teal" aria-hidden="true" />
                  {s}
                </li>
              ))}
            </ul>
          </div>
          <aside className="h-fit space-y-4 rounded-[var(--radius-card)] border border-line bg-surface p-6 lg:col-span-4">
            <h2 className="text-lg font-extrabold">فهرست رسمی رشته‌ها</h2>
            <p className="text-sm leading-7 text-soft">
              این صفحه معرفی کلی حوزه (داده نمونه) است. برای رشته‌ها،
              آموزشکده‌ها و شرایط پذیرش رسمی به وب‌سایت دانشگاه مراجعه کنید.
            </p>
            <ButtonLink href={SITE.officialUrl} external className="w-full">
              وب‌سایت رسمی دانشگاه
              <ArrowUpLeft className="size-4" aria-hidden="true" />
            </ButtonLink>
          </aside>
        </div>
      </div>
    </>
  );
}
