import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { FIELDS } from "@/content/fields";
import { toFa } from "@/lib/utils/persian";
import { FieldIconView } from "./field-icon";
import { SectionHeading } from "./section-heading";

/** فهرست سطری (شبیه فهرست یک کاتالوگ فنی) به‌جای شبکه کارت‌های هم‌شکل. */
export function FieldsSection() {
  return (
    <section id="fields" aria-labelledby="fields-title" className="container-page pt-28">
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <SectionHeading
              id="fields-title"
              title="حوزه‌های آموزشی و مهارتی"
              note="هشت حوزه کلی برای شروع جست‌وجو. فهرست رسمی رشته‌ها و آموزشکده‌ها در وب‌سایت اصلی دانشگاه است."
              dimension={`${toFa(FIELDS.length)} حوزه`}
            />
            <p className="rounded-lg border border-dashed border-line p-4 text-sm leading-7 text-soft">
              توجه: این دسته‌بندی «داده نمونه» است و از فهرست رسمی دانشگاه گرفته نشده است.
            </p>
          </div>
        </div>
        <ul className="divide-y divide-line border-y border-line lg:col-span-8">
          {FIELDS.map((f) => (
            <li key={f.slug}>
              <Link
                href={`/fields/${f.slug}`}
                className="group grid grid-cols-[auto_1fr_auto] items-center gap-4 px-1 py-5 transition-colors hover:bg-surface sm:gap-6 sm:px-4"
              >
                <span className="flex size-14 items-center justify-center rounded-xl border border-line bg-surface text-teal transition-colors group-hover:border-teal group-hover:bg-teal group-hover:text-brand-fg">
                  <FieldIconView name={f.icon} className="size-7" />
                </span>
                <span className="min-w-0">
                  <span className="block text-lg font-extrabold">{f.title}</span>
                  <span className="mt-0.5 block text-sm leading-7 text-soft">{f.summary}</span>
                  <span className="mt-2 hidden flex-wrap gap-1.5 sm:flex">
                    {f.skills.map((s) => (
                      <span key={s} className="rounded-md bg-sunken px-2 py-0.5 text-xs font-medium text-soft">{s}</span>
                    ))}
                  </span>
                </span>
                <ArrowLeft className="size-5 text-soft transition-transform group-hover:-translate-x-1 group-hover:text-teal" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
