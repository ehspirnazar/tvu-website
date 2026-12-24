import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="container-page flex min-h-[58vh] flex-col items-center justify-center gap-4 py-20 text-center sm:py-24">
        <p className="type-eyebrow">خطای ۴۰۴</p>
        <p className="ltr text-7xl font-black leading-none tracking-tight text-amber sm:text-8xl" aria-hidden="true">
          404
        </p>
        <h1 className="type-h1 mt-2">صفحه‌ای که دنبالش بودید پیدا نشد</h1>
        <p className="type-lead max-w-md">
          ممکن است نشانی اشتباه باشد یا خبر مورد نظر حذف یا از حالت انتشار خارج شده باشد.
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/">بازگشت به صفحه اصلی</ButtonLink>
          <ButtonLink href="/news" variant="secondary">
            اخبار و اطلاعیه‌ها
          </ButtonLink>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
