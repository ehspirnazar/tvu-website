"use client";

import { Button } from "@/components/ui/button";

export default function GlobalRouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="container-page flex min-h-[60vh] flex-col items-center justify-center gap-5 py-20 text-center">
      <p className="ltr text-8xl font-black text-amber" aria-hidden="true">500</p>
      <h1 className="text-3xl font-black">مشکلی در سرور رخ داد</h1>
      <p className="max-w-md text-soft">درخواست شما انجام نشد. چند لحظه بعد دوباره تلاش کنید؛ اگر مشکل ادامه داشت به مدیر سایت خبر دهید.</p>
      {error.digest && <p className="ltr text-xs text-soft">کد پیگیری: {error.digest}</p>}
      <Button onClick={reset}>تلاش دوباره</Button>
    </main>
  );
}
