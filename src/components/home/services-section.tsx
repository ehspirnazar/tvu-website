import { ArrowUpLeft } from "lucide-react";
import { SERVICES } from "@/content/site";
import { toFa } from "@/lib/utils/persian";
import { ServiceIcon } from "@/components/layout/service-icon";
import { SectionHeading } from "./section-heading";

export function ServicesSection() {
  return (
    <section id="services" aria-labelledby="services-title" className="on-dark mt-20 bg-console text-console-fg sm:mt-28">
      <div className="bg-console-wash">
        <div className="container-page py-16 sm:py-20">
          <SectionHeading
            id="services-title"
            inverted
            title="خدمات و دسترسی سریع"
            note="سامانه‌های آموزشی، پذیرش و خدمات دانشجویی در یک نگاه. هر پیوند به سامانه‌ی واقعی مربوط باز می‌شود."
            dimension={`${toFa(SERVICES.length)} سامانه`}
          />
          <ul className="reveal-up grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((s, i) => (
              <li key={s.id} className="border-t border-console-fg/15">
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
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
        </div>
      </div>
    </section>
  );
}
