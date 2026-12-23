"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { deleteNewsAction } from "@/lib/actions/news.actions";

export function DeleteNewsButton({ id, title, redirectTo }: { id: string; title: string; redirectTo?: string }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();

  const confirm = () =>
    start(async () => {
      const res = await deleteNewsAction(id);
      if (res.ok) {
        toast.success("خبر حذف شد.");
        setOpen(false);
        if (redirectTo) router.push(redirectTo);
        router.refresh();
      } else {
        toast.error(res.message ?? "حذف انجام نشد.");
      }
    });

  return (
    <>
      <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(true)} aria-label={`حذف خبر «${title}»`} className="text-danger hover:bg-danger-soft">
        <Trash2 className="size-4" aria-hidden="true" />
        حذف
      </Button>
      <Modal open={open} onClose={() => !pending && setOpen(false)} title="حذف خبر">
        <p className="leading-8 text-soft">
          آیا از حذف «<bdi className="font-bold text-ink">{title}</bdi>» مطمئن هستید؟ خبر از سایت برداشته می‌شود، اما سابقه آن در دیتابیس و گزارش فعالیت‌ها می‌ماند (حذف نرم).
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => setOpen(false)} disabled={pending}>انصراف</Button>
          <Button type="button" variant="danger" onClick={confirm} disabled={pending}>{pending ? "در حال حذف…" : "بله، حذف شود"}</Button>
        </div>
      </Modal>
    </>
  );
}
