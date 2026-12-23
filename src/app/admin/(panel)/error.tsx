"use client";

import { Button } from "@/components/ui/button";

export default function PanelError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
      <h1 className="text-2xl font-black">خطا در بارگذاری این بخش</h1>
      <p className="max-w-md text-soft">ارتباط با پایگاه داده یا سرور با مشکل روبه‌رو شد. دوباره تلاش کنید.</p>
      {error.digest && <p className="ltr text-xs text-soft">{error.digest}</p>}
      <Button onClick={reset}>تلاش دوباره</Button>
    </div>
  );
}
