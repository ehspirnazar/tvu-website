import { ArrowUpLeft } from "lucide-react";
import type { PublicServiceLink } from "@/lib/content/public-types";
import { toFa } from "@/lib/utils/persian";
import { NewsImage } from "@/components/news/news-image";
import { ServiceIcon } from "@/components/layout/service-icon";
import { SectionHeading } from "./section-heading";

export function ServicesSection({
  services,
  sectionImageUrl = null,
}: {
  services: PublicServiceLink[];
  sectionImageUrl?: string | null;
}) {
  return (
    <section id="services" aria-labelledby="services-title" className="on-dark mt-20 bg-console text-console-fg sm:mt-28">
      <div className="bg-console-wash">
        <div className="container-page py-16 sm:py-20">
          <SectionHeading
            id="services-title"
            inverted
            title="خدمات و دسترسی سریع"
            note="سامانه‌های آموزشی، پذیرش و خدمات دانشجویی در یک نگاه. هر پیوند به سامانه‌ی واقعی مربوط باز می‌شود."
            dimension={`${toFa(services.length)} سامانه`}
          />
          {sectionImageUrl && (
            <div
              data-testid="section-image-services"
              className="reveal-up mb-8 overflow-hidden rounded-2xl border border-console-fg/15 bg-console/40"
            >
              <NewsImage src={sectionImageUrl} alt="" className="aspect-[21/7] w-full opacity-90" />
            </div>
          )}
          {services.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-console-fg/20 p-8 text-center text-sm leading-8 text-console-fg/70">
              هنوز لینک دسترسی سریعی ثبت نشده است.
            </p>
          ) : (
            <ul className="reveal-up grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((s, i) => (
                <li key={s.id} className="border-t border-console-fg/15">
                  <a
                    href={s.href}
                    target={s.openInNewTab ? "_blank" : undefined}
                    rel={s.openInNewTab ? "noopener noreferrer" : undefined}
                    className="group flex h-full flex-col gap-4 py-7 transition-colors focus-visible:outline-offset-4 sm:px-1"
                  >
                    <span className="flex items-start justify-between gap-4">
                      <span className="flex size-11 items-center justify-center rounded-xl border border-console-fg/15 bg-console-fg/[0.06] text-console-gold transition-colors duration-300 group-hover:border-console-gold group-hover:bg-console-gold group-hover:text-console">
                        <ServiceIcon name={s.icon} className="size-[1.35rem]" />
                      </span>
                      <span className="ltr text-xs font-bold text-console-fg/55 tabular-nums" aria-hidden="true">
                        {toFa(i + 1).padStart(2, "۰")}
                      </span>
                    </span>
                    <span className="space-y-2">
                      <span className="block text-lg font-extrabold text-console-fg transition-colors group-hover:text-console-gold">
                        {s.title}
                      </span>
                      <span className="block text-sm leading-7 text-console-fg/70">{s.description}</span>
                    </span>
                    <span className="mt-auto flex items-center justify-between gap-3 border-t border-console-fg/10 pt-4">
                      <span className="ltr text-xs font-semibold text-console-accent">{s.host}</span>
                      <ArrowUpLeft
                        className="size-4 text-console-fg/45 transition-all group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-console-gold"
                        aria-hidden="true"
                      />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
