import { LogOut } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/lib/actions/auth.actions";
import { requireAdmin } from "@/lib/auth/session";
import { isDemoMode } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  // لایه اصلی احراز هویت سمت سرور (علاوه بر proxy). پرچم duringPasswordChange فقط برای
  // باز ماندن صفحه پروفایل است؛ مسدودسازی واقعی در تک‌تک صفحات و اکشن‌ها انجام می‌شود.
  const admin = await requireAdmin({ duringPasswordChange: true });
  const demo = isDemoMode();
  return (
    <AdminShell
      username={admin.username}
      readOnly={demo}
      footer={
        demo ? (
          <p className="text-xs leading-6 text-soft">حالت نمایشی — بدون ورود واقعی و بدون ذخیره‌سازی تغییرات.</p>
        ) : (
          <form action={logoutAction}>
            <Button type="submit" variant="secondary" className="w-full">
              <LogOut className="size-4" aria-hidden="true" />
              خروج از حساب
            </Button>
          </form>
        )
      }
    >
      {children}
    </AdminShell>
  );
}