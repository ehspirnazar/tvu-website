"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="fa" dir="rtl">
      <body style={{ fontFamily: "Tahoma, sans-serif", textAlign: "center", padding: "4rem 1rem" }}>
        <h1>خطای غیرمنتظره</h1>
        <p>برنامه با مشکل جدی روبه‌رو شد.</p>
        <button onClick={reset} style={{ padding: "0.6rem 1.4rem", cursor: "pointer" }}>تلاش دوباره</button>
      </body>
    </html>
  );
}
