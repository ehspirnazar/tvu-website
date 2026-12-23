import { Search } from "lucide-react";
import { Logo } from "./logo";
import { NavLinks } from "./nav-links";
import { SystemsMenu } from "./systems-menu";
import { ThemeToggle } from "./theme-toggle";
import { MobileNav } from "./mobile-nav";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur supports-[backdrop-filter]:bg-paper/75">
      <div className="container-page flex h-16 items-center justify-between gap-4 lg:h-[4.5rem]">
        <Logo />

        <nav aria-label="منوی اصلی" className="hidden lg:block">
          <NavLinks />
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <form action="/news" role="search" className="relative">
            <label htmlFor="d-search" className="sr-only">جست‌وجو در اخبار</label>
            <input
              id="d-search"
              name="q"
              type="search"
              placeholder="جست‌وجو در اخبار"
              className="h-10 w-48 rounded-lg border border-line bg-surface ps-3 pe-10 text-sm transition-[width] focus:w-60 focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30"
            />
            <button type="submit" aria-label="جست‌وجو" className="absolute end-1 top-1 inline-flex size-8 items-center justify-center rounded-md text-soft hover:text-ink">
              <Search className="size-4" aria-hidden="true" />
            </button>
          </form>
          <SystemsMenu />
          <ThemeToggle />
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle />
          <MobileNav />
        </div>
      </div>
    </header>
  );
}
