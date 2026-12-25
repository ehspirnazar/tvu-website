import type { Metadata } from "next";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getPublicServices } from "@/services/public-content.service";
import { getPublicSiteSettings } from "@/services/public-settings.service";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSiteSettings();
  const description = `اخبار و اطلاعیه‌ها، حوزه‌های آموزشی و مهارتی و دسترسی سریع به سامانه‌های ${settings.siteName}.`;
  return {
    title: { default: settings.siteName, template: `%s | ${settings.siteName}` },
    description,
    applicationName: settings.siteName,
    openGraph: {
      type: "website",
      locale: "fa_IR",
      siteName: settings.siteName,
      title: settings.siteName,
      description,
      images: [{ url: "/images/og-cover.png", width: 1200, height: 630, alt: settings.siteName }],
    },
    twitter: {
      card: "summary_large_image",
      title: settings.siteName,
      description,
      images: ["/images/og-cover.png"],
    },
  };
}

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [services, settings] = await Promise.all([getPublicServices(), getPublicSiteSettings()]);
  return (
    <div data-palette={settings.primaryPalette} data-testid="site-shell" className="min-h-dvh bg-paper text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[70] focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-brand-fg focus:shadow-lift"
      >
        رفتن به محتوای اصلی
      </a>
      <SiteHeader services={services} siteName={settings.siteName} logoUrl={settings.logoUrl} />
      <main id="main">{children}</main>
      <SiteFooter services={services} siteName={settings.siteName} logoUrl={settings.logoUrl} />
    </div>
  );
}
