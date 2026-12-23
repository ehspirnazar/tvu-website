"use client";

import { Toaster } from "sonner";
import { useTheme } from "next-themes";

export function AppToaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      dir="rtl"
      position="bottom-center"
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      toastOptions={{ style: { fontFamily: "var(--font-vazir), Vazirmatn, system-ui, sans-serif" } }}
    />
  );
}
