import { LogOut } from "lucide-react";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/lib/actions/auth.actions";
import { requireAdmin } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  // لایه اصلی احراز هویت سمت سرور (علاوه بر proxy)
  const admin = await requireAdmin();
  return (
    <div className="min-h-dvh bg-paper">
      <AdminSidebar
        username={admin.username}
        footer={
          <form action={logoutAction}>
            <Button type="submit" variant="secondary" className="w-full">
              <LogOut className="size-4" aria-hidden="true" />
              خروج از حساب
            </Button>
          </form>
        }
      />
      <main className="lg:ps-64">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-10">{children}</div>
      </main>
    </div>
  );
}
