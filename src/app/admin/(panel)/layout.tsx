import { LogOut } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/lib/actions/auth.actions";
import { requireAdmin } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  // لایه اصلی احراز هویت سمت سرور (علاوه بر proxy)
  const admin = await requireAdmin();
  return (
    <AdminShell
      username={admin.username}
      footer={
        <form action={logoutAction}>
          <Button type="submit" variant="secondary" className="w-full">
            <LogOut className="size-4" aria-hidden="true" />
            خروج از حساب
          </Button>
        </form>
      }
    >
      {children}
    </AdminShell>
  );
}