import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { LoginForm } from "@/components/admin/login-form";
import { LogoMark } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { getAdmin } from "@/lib/auth/session";
import { isDemoMode } from "@/lib/env";
import { ButtonLink } from "@/components/ui/button";
import { first } from "@/lib/utils/pagination";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "ورود مدیر" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (isDemoMode()) {
    return (
      <main className="grid min-h-dvh place-items-center bg-paper px-5 py-12">
        <section
          data-testid="demo-login-notice"
          aria-labelledby="demo-login-title"
          className="w-full max-w-md space-y-6 rounded-[var(--radius-card)] border border-line bg-surface p-8 text-center"
        >
          <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-teal-soft text-teal">
            <ShieldCheck className="size-6" aria-hidden="true" />
          </span>
          <div className="space-y-2">
            <h1 id="demo-login-title" className="text-2xl font-black">
              حالت نمایشی — ورود غیرفعال است
            </h1>
            <p className="text-sm leading-7 text-soft">
              در حالت نمایشی (Demo) داده‌ها نمونه و فقط‌خواندنی هستند. ورود مدیر و هرگونه ایجاد، ویرایش یا حذف
              در این حالت غیرفعال است؛ می‌توانید پنل نمایشی را ببینید یا به وب‌سایت عمومی بروید.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <ButtonLink href="/admin/dashboard">مشاهده پنل نمایشی</ButtonLink>
            <ButtonLink href="/" variant="secondary">
              بازگشت به وب‌سایت
            </ButtonLink>
          </div>
        </section>
      </main>
    );
  }
  if (await getAdmin()) redirect("/admin/dashboard");
  const sp = await searchParams;
  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <section className="bg-blueprint-fine relative hidden flex-col justify-between bg-console p-12 text-console-fg lg:flex" aria-hidden="true">
        <div className="flex items-center gap-3">
          <LogoMark className="size-12" />
          <span className="text-xl font-extrabold">دانشگاه ملی مهارت</span>
        </div>
        <div className="space-y-4">
          <p className="text-4xl font-black leading-[1.6]">مدیریت محتوای سایت،<br />ساده و قابل‌پیگیری</p>
          <p className="max-w-md leading-8 text-console-fg/70">هر ایجاد، ویرایش و حذف در گزارش فعالیت‌ها ثبت می‌شود.</p>
        </div>
        <p className="text-xs text-console-fg/50">بخش مدیریت فقط برای مدیر سایت است.</p>
      </section>

      <section className="relative flex items-center justify-center px-5 py-12">
        <div className="absolute end-5 top-5"><ThemeToggle /></div>
        <div className="w-full max-w-md space-y-8">
          <div className="space-y-3">
            <span className="flex size-12 items-center justify-center rounded-xl bg-teal-soft text-teal"><ShieldCheck className="size-6" aria-hidden="true" /></span>
            <h1 className="text-3xl font-black">ورود به پنل مدیریت</h1>
            <p className="text-soft">نام کاربری یا ایمیل و رمز عبور مدیر را وارد کنید.</p>
          </div>
          <LoginForm passwordChanged={first(sp.changed) === "1"} />
          <Link href="/" className="inline-block text-sm font-semibold text-teal hover:underline">بازگشت به وب‌سایت</Link>
        </div>
      </section>
    </main>
  );
}
