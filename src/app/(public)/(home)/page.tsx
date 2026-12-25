import { FieldsSection } from "@/components/home/fields-section";
import { Hero } from "@/components/home/hero";
import { NewsSection } from "@/components/home/news-section";
import { ServicesSection } from "@/components/home/services-section";
import { getHomeNews } from "@/services/news.service";
import { getPublicFields, getPublicServices } from "@/services/public-content.service";

// محتوای صفحه از دیتابیس خوانده می‌شود؛ رندر پویا تغییرات مدیر را بلافاصله نشان می‌دهد.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [items, fields, services] = await Promise.all([getHomeNews(5), getPublicFields(), getPublicServices()]);
  return (
    <>
      <Hero featured={items[0] ?? null} />
      <NewsSection items={items} />
      <FieldsSection fields={fields} />
      <ServicesSection services={services} />
    </>
  );
}
