import type { Metadata } from "next";
import { Breadcrumb } from "@/components/ui/misc";
import { PageTitle } from "@/components/admin/page-title";
import { DemoUnavailable } from "@/components/admin/demo-unavailable";
import { EventForm } from "@/components/admin/event-form";
import { requireAdmin } from "@/lib/auth/session";
import { canPublishContent } from "@/lib/auth/permissions";
import { isDemoMode } from "@/lib/env";

export const metadata: Metadata = { title: "رویداد جدید" };

export default async function NewEventPage() {
  if (isDemoMode()) return <DemoUnavailable title="رویداد جدید" />;
  const admin = await requireAdmin();
  return (
    <>
      <Breadcrumb
        items={[
          { label: "داشبورد", href: "/admin/dashboard" },
          { label: "رویدادها", href: "/admin/events" },
          { label: "رویداد جدید" },
        ]}
      />
      <div className="mt-4" />
      <PageTitle title="ایجاد رویداد جدید" />
      <EventForm
        mode="create"
        canPublish={canPublishContent(admin, "EVENTS")}
        defaultValues={{
          title: "",
          slug: "",
          summary: "",
          content: "",
          contentFormat: "html",
          image: "",
          startAt: "",
          endAt: "",
          location: "",
          status: "DRAFT",
        }}
      />
    </>
  );
}
