"use client";

import { Button } from "@/components/ui/button";

export default function GlobalRouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="container-page flex min-h-[60vh] flex-col items-center justify-center gap-4 py-20 text-center sm:py-24">
      <p className="type-eyebrow">خطای سرور</p>
      <p className="ltr text-7xl font-black leading-none tracking-tight text-amber sm:text-8xl" aria-hidden="true">
        500
      </p>
      <h1 className="type-h1 mt-2">مشکلی در سرور رخ داد</h1>
      <p className="type-lead max-w-md">
        درخواست شما انجام نشد. چند لحظه بعد دوباره تلاش کنید؛ اگر مشکل ادامه داشت به مدیر سایت خبر دهید.
      </p>
      {error.digest && <p className="ltr text-xs text-soft">کد پیگیری: {error.digest}</p>}
      <Button onClick={reset} className="mt-3">
        تلاش دوباره
      </Button>
    </main>
  );
}
