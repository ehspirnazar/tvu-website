"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { deleteEntryAction } from "@/lib/actions/content.actions";
import { CONTENT_KIND_META, type ContentKind } from "@/lib/content/kinds";

export function DeleteEntryButton({
  kind,
  id,
  title,
  redirectTo,
}: {
  kind: ContentKind;
  id: string;
  title: string;
  redirectTo?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  const meta = CONTENT_KIND_META[kind];

  const confirm = () =>
    start(async () => {
      const res = await deleteEntryAction(kind, id);
      if (res.ok) {
        toast.success(res.message ?? `${meta.label} حذف شد.`);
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
        aria-label={`حذف ${meta.label} «${title}»`}
        className="text-danger hover:bg-danger-soft"
      >
        <Trash2 className="size-4" aria-hidden="true" />
        حذف
      </Button>
      <Modal open={open} onClose={() => !pending && setOpen(false)} title={`حذف ${meta.label}`}>
        <p className="leading-8 text-soft">
          آیا از حذف «<bdi className="font-bold text-ink">{title}</bdi>» مطمئن هستید؟ {meta.label} از سایت برداشته می‌شود، اما سابقه آن
          در دیتابیس و گزارش فعالیت‌ها می‌ماند (حذف نرم).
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
