import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getPublicServices } from "@/services/public-content.service";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const services = await getPublicServices();
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[70] focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-brand-fg focus:shadow-lift"
      >
        رفتن به محتوای اصلی
      </a>
      <SiteHeader services={services} />
      <main id="main">{children}</main>
      <SiteFooter services={services} />
    </>
  );
}
