import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="container-page flex min-h-[55vh] flex-col items-center justify-center gap-5 py-20 text-center">
        <p className="ltr text-8xl font-black text-amber" aria-hidden="true">404</p>
        <h1 className="text-3xl font-black">صفحه‌ای که دنبالش بودید پیدا نشد</h1>
        <p className="max-w-md text-soft">ممکن است نشانی اشتباه باشد یا خبر مورد نظر حذف یا از حالت انتشار خارج شده باشد.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <ButtonLink href="/">بازگشت به صفحه اصلی</ButtonLink>
          <ButtonLink href="/news" variant="secondary">اخبار و اطلاعیه‌ها</ButtonLink>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
