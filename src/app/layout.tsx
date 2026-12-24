import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { ThemeProvider } from "next-themes";
import { AppToaster } from "@/components/ui/toaster";
import "./globals.css";

const vazir = localFont({
  src: "./fonts/Vazirmatn-Variable.woff2",
  variable: "--font-vazir",
  weight: "100 900",
  display: "swap",
  fallback: ["system-ui", "Tahoma", "sans-serif"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "دانشگاه ملی مهارت", template: "%s | دانشگاه ملی مهارت" },
  description: "اخبار و اطلاعیه‌ها، حوزه‌های آموزشی و مهارتی و دسترسی سریع به سامانه‌های دانشگاه ملی مهارت.",
  applicationName: "دانشگاه ملی مهارت",
  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: "دانشگاه ملی مهارت",
    title: "دانشگاه ملی مهارت",
    description: "اخبار و اطلاعیه‌ها، حوزه‌های آموزشی و مهارتی و دسترسی سریع به سامانه‌های دانشگاه ملی مهارت.",
    images: [{ url: "/images/og-cover.png", width: 1200, height: 630, alt: "دانشگاه ملی مهارت" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "دانشگاه ملی مهارت",
    description: "اخبار و اطلاعیه‌ها، حوزه‌های آموزشی و مهارتی و دسترسی سریع به سامانه‌های دانشگاه ملی مهارت.",
    images: ["/images/og-cover.png"],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f1e9" },
    { media: "(prefers-color-scheme: dark)", color: "#07131b" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning className={vazir.variable}>
      <body className="min-h-dvh antialiased">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          {children}
          <AppToaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
