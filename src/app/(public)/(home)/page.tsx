import type { Metadata } from "next";
import { FieldsSection } from "@/components/home/fields-section";
import { Hero } from "@/components/home/hero";
import { NewsSection } from "@/components/home/news-section";
import { ServicesSection } from "@/components/home/services-section";
import { getHomeNews } from "@/services/news.service";
import { getPublicFields, getPublicServices } from "@/services/public-content.service";
import { getPublicSiteSettings } from "@/services/public-settings.service";

// محتوای صفحه از دیتابیس خوانده می‌شود؛ رندر پویا تغییرات مدیر را بلافاصله نشان می‌دهد.
export const dynamic = "force-dynamic";
// openGraph و twitter از layout ریشه به ارث می‌رسند؛ فقط canonical صفحه اصلی اضافه می‌شود.
export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const [items, fields, services, settings] = await Promise.all([
    getHomeNews(5),
    getPublicFields(),
    getPublicServices(),
    getPublicSiteSettings(),
  ]);
  const newsItems = items.map((n) => ({
    ...n,
    image: n.image ?? settings.defaultNewsImageUrl,
  }));
  return (
    <>
      <Hero
        featured={newsItems[0] ?? null}
        siteName={settings.siteName}
        heroImageUrl={settings.heroImageUrl}
        sectionImageUrl={settings.sectionImages.hero}
      />
      <NewsSection items={newsItems} sectionImageUrl={settings.sectionImages.news} />
      <FieldsSection fields={fields} sectionImageUrl={settings.sectionImages.fields} />
      <ServicesSection services={services} sectionImageUrl={settings.sectionImages.services} />
    </>
  );
}
