import { ArrowUpLeft } from "lucide-react";
import { SERVICES } from "@/content/site";
import { toFa } from "@/lib/utils/persian";
import { ServiceIcon } from "@/components/layout/service-icon";
import { SectionHeading } from "./section-heading";

export function ServicesSection() {
  return (
    <section id="services" aria-labelledby="services-title" className="mt-28 bg-console text-console-fg">
      <div className="bg-blueprint-fine">
        <div className="container-page py-20">
          <SectionHeading
            id="services-title"
            inverted
            title="خدمات و دسترسی سریع"
            note="سامانه‌های آموزشی، پذیرش و خدمات دانشجویی در یک نگاه. هر کارت به سامانه‌ی واقعی مربوط باز می‌شود."
            dimension={`${toFa(SERVICES.length)} سامانه`}
          />
          <ul className="grid gap-px overflow-hidden rounded-[var(--radius-card)] border border-console-fg/15 bg-console-fg/15 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((s) => (
              <li key={s.id} className="bg-console">
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex h-full flex-col gap-4 p-6 transition-colors hover:bg-console-fg/[0.06] focus-visible:bg-console-fg/[0.06]"
                >
                  <span className="flex items-start justify-between">
                    <span className="flex size-12 items-center justify-center rounded-lg bg-amber text-[#0a2233]">
                      <ServiceIcon name={s.icon} className="size-6" />
                    </span>
                    <ArrowUpLeft className="size-5 text-console-fg/50 transition-colors group-hover:text-amber" aria-hidden="true" />
                  </span>
                  <span className="space-y-1.5">
                    <span className="block text-lg font-extrabold">{s.title}</span>
                    <span className="block text-sm leading-7 text-console-fg/75">{s.description}</span>
                  </span>
                  <span className="ltr mt-auto text-xs font-semibold text-[#62d0d8]">{s.host}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
