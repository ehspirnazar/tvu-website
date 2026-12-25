import { ArrowUpLeft, Search } from "lucide-react";
import { SITE } from "@/content/site";
import { staticPublicServices, type PublicServiceLink } from "@/lib/content/public-types";
import { Logo } from "./logo";
import { NavLinks } from "./nav-links";
import { SystemsMenu } from "./systems-menu";
import { ThemeToggle } from "./theme-toggle";
import { MobileNav } from "./mobile-nav";

export function SiteHeader({
  services = staticPublicServices(),
  siteName = SITE.name,
  logoUrl = null,
}: {
  services?: PublicServiceLink[];
  siteName?: string;
  logoUrl?: string | null;
}) {
  return (
    <header className="sticky top-0 z-40">
      <div className="on-dark hidden border-b border-console-fg/10 bg-console text-console-fg md:block">
        <div className="container-page flex h-9 items-center justify-between gap-4 text-[0.72rem] font-medium">
          <p className="inline-flex items-center gap-2 text-console-fg/80">
            <span className="size-1.5 rounded-full bg-console-gold" aria-hidden="true" />
            آموزش فنی، حرفه‌ای و مهارتی؛ از کارگاه تا بازار کار
          </p>
          <a
            href={SITE.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-console-accent transition-colors hover:text-console-gold"
          >
            وب‌سایت رسمی دانشگاه
            <ArrowUpLeft className="size-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className="border-b border-line bg-paper">
        <div className="container-page flex h-[4.25rem] items-center justify-between gap-4">
          <Logo siteName={siteName} logoUrl={logoUrl} />

          <nav aria-label="منوی اصلی" className="hidden xl:block">
            <NavLinks />
          </nav>

          <div className="hidden items-center gap-2 xl:flex">
            <form action="/news" role="search" className="relative me-1">
              <label htmlFor="d-search" className="sr-only">
                جست‌وجو در اخبار
              </label>
              <input
                id="d-search"
                name="q"
                type="search"
                placeholder="جست‌وجو در اخبار"
                className="h-10 w-48 rounded-lg border border-line bg-surface ps-3.5 pe-10 text-sm placeholder:text-soft transition-[width,background-color,border-color] duration-200 hover:border-line-strong focus:w-60 focus:border-ring focus:outline-none"
              />
              <button
                type="submit"
                aria-label="جست‌وجو"
                className="absolute end-1 top-1 inline-flex size-8 items-center justify-center rounded-md text-soft transition-colors hover:bg-sunken hover:text-teal"
              >
                <Search className="size-4" aria-hidden="true" />
              </button>
            </form>
            <SystemsMenu services={services} />
            <ThemeToggle />
          </div>

          <div className="flex items-center gap-2 xl:hidden">
            <ThemeToggle />
            <MobileNav services={services} siteName={siteName} logoUrl={logoUrl} />
          </div>
        </div>
      </div>
    </header>
  );
}
