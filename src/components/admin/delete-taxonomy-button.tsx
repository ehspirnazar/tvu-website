"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { deleteCategoryAction, deleteQuickLinkAction } from "@/lib/actions/taxonomy.actions";

/** حذف قطعی حوزه آموزشی یا لینک سریع با تأیید؛ سابقه در AuditLog باقی می‌ماند. */
export function DeleteTaxonomyButton({
  kind,
  id,
  title,
  entityLabel,
  redirectTo,
}: {
  kind: "category" | "quickLink";
  id: string;
  title: string;
  entityLabel: string;
  redirectTo?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();

  const confirm = () =>
    start(async () => {
      const res = kind === "category" ? await deleteCategoryAction(id) : await deleteQuickLinkAction(id);
      if (res.ok) {
        toast.success(res.message ?? `${entityLabel} حذف شد.`);
        setOpen(false);
        if (redirectTo) router.push(redirectTo);
        router.refresh();
      } else {
        toast.error(res.message ?? "حذف انجام نشد.");
      }
    });

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
        aria-label={`حذف ${entityLabel} «${title}»`}
        className="text-danger hover:bg-danger-soft"
      >
        <Trash2 className="size-4" aria-hidden="true" />
        حذف
      </Button>
      <Modal open={open} onClose={() => !pending && setOpen(false)} title={`حذف ${entityLabel}`}>
        <p className="leading-8 text-soft">
          آیا از حذف «<bdi className="font-bold text-ink">{title}</bdi>» مطمئن هستید؟ این {entityLabel} برای همیشه از سایت
          حذف می‌شود؛ سابقه آن در گزارش فعالیت‌ها باقی می‌ماند.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => setOpen(false)} disabled={pending}>
            انصراف
          </Button>
          <Button type="button" variant="danger" onClick={confirm} disabled={pending}>
            {pending ? "در حال حذف…" : "بله، حذف شود"}
          </Button>
        </div>
      </Modal>
    </>
  );
}
