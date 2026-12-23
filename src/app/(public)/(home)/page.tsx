import { FieldsSection } from "@/components/home/fields-section";
import { Hero } from "@/components/home/hero";
import { NewsSection } from "@/components/home/news-section";
import { ServicesSection } from "@/components/home/services-section";
import { getHomeNews } from "@/services/news.service";

// اخبار از دیتابیس خوانده می‌شود؛ رندر پویا تضمین می‌کند تغییرات مدیر بلافاصله دیده شود.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const items = await getHomeNews(5);
  return (
    <>
      <Hero featured={items[0] ?? null} />
      <NewsSection items={items} />
      <FieldsSection />
      <ServicesSection />
    </>
  );
}
