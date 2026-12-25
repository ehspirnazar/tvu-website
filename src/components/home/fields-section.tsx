import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { PublicField } from "@/lib/content/public-types";
import { toFa } from "@/lib/utils/persian";
import { NewsImage } from "@/components/news/news-image";
import { FieldIconView } from "./field-icon";
import { SectionHeading } from "./section-heading";

/** فهرست سطری (شبیه فهرست یک کاتالوگ دانشگاهی) به‌جای شبکه کارت‌های هم‌شکل. */
export function FieldsSection({
  fields,
  sectionImageUrl = null,
}: {
  fields: PublicField[];
  sectionImageUrl?: string | null;
}) {
  return (
    <section id="fields" aria-labelledby="fields-title" className="container-page pt-20 sm:pt-28">
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-32">
            <SectionHeading
              id="fields-title"
              title="حوزه‌های آموزشی و مهارتی"
              note="حوزه‌های کلی برای شروع جست‌وجو. فهرست رسمی رشته‌ها و آموزشکده‌ها در وب‌سایت اصلی دانشگاه است."
              dimension={`${toFa(fields.length)} حوزه`}
            />
            <p className="border-s-2 border-amber/70 ps-4 text-sm leading-7 text-soft">
              این فهرست توسط مدیران سایت نگهداری می‌شود؛ برای رشته‌ها و آموزشکده‌های رسمی به وب‌سایت دانشگاه مراجعه کنید.
            </p>
            {sectionImageUrl && (
              <div
                data-testid="section-image-fields"
                className="mt-6 overflow-hidden rounded-2xl border border-line bg-sunken"
              >
                <NewsImage src={sectionImageUrl} alt="" className="aspect-[16/10] w-full" />
              </div>
            )}
          </div>
        </div>

        {fields.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line bg-surface p-8 text-center text-sm leading-8 text-soft lg:col-span-8">
            هنوز حوزه‌ای برای نمایش ثبت نشده است.
          </p>
        ) : (
          <ul className="reveal-up divide-y divide-line border-y border-line lg:col-span-8">
            {fields.map((f) => (
              <li key={f.slug}>
                <Link
                  href={`/fields/${f.slug}`}
                  className="group -mx-3 grid grid-cols-[auto_1fr_auto] items-center gap-4 rounded-xl px-3 py-5 transition-colors hover:bg-surface sm:gap-6 sm:px-4"
                >
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-teal transition-colors duration-300 group-hover:border-brand group-hover:bg-brand group-hover:text-brand-fg sm:size-14">
                    <FieldIconView name={f.icon} className="size-6 sm:size-7" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-lg font-extrabold transition-colors group-hover:text-teal">
                      {f.title}
                    </span>
                    <span className="mt-0.5 block text-sm leading-7 text-soft">{f.summary}</span>
                    <span className="mt-2.5 hidden flex-wrap gap-1.5 sm:flex">
                      {f.skills.map((s) => (
                        <span
                          key={s}
                          className="rounded-md bg-sunken px-2 py-0.5 text-xs font-medium text-soft"
                        >
                          {s}
                        </span>
                      ))}
                    </span>
                  </span>
                  <span
                    className="flex size-9 items-center justify-center rounded-full border border-line text-soft transition-colors duration-300 group-hover:border-teal group-hover:bg-teal group-hover:text-brand-fg sm:size-10"
                    aria-hidden="true"
                  >
                    <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
