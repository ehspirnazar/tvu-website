"use client";

import { useState } from "react";
import { Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { diffObjects } from "@/lib/utils/diff";

const KEY_LABEL: Record<string, string> = {
  title: "عنوان", slug: "شناسه", excerpt: "خلاصه", image: "تصویر", publisher: "منتشرکننده", status: "وضعیت",
  isFeatured: "خبر ویژه", categoryId: "دسته‌بندی", publishedAt: "تاریخ انتشار", deletedAt: "تاریخ حذف",
  contentLength: "طول متن", contentHash: "اثر انگشت متن", username: "نام کاربری", email: "ایمیل", passwordChanged: "تغییر رمز عبور",
};

function show(v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof v === "boolean") return v ? "بله" : "خیر";
  return String(v);
}

export type LogDetailsProps = {
  description: string;
  ipAddress: string | null;
  before: unknown;
  after: unknown;
};

export function LogDetails({ description, ipAddress, before, after }: LogDetailsProps) {
  const [open, setOpen] = useState(false);
  const diff = diffObjects(before, after);
  const onlyAfter = !before && !!after;

  return (
    <>
      <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(true)}>
        <Eye className="size-4" aria-hidden="true" />
        جزئیات
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="جزئیات تغییر" wide>
        <p className="mb-4 font-semibold">{description}</p>
        {ipAddress && <p className="ltr mb-4 text-xs text-soft">IP: {ipAddress}</p>}
        {!before && !after ? (
          <p className="text-soft">برای این رویداد داده‌ای ثبت نشده است.</p>
        ) : onlyAfter ? (
          <dl className="grid gap-2 text-sm">
            {Object.entries(after as Record<string, unknown>).map(([k, v]) => (
              <div key={k} className="flex flex-wrap gap-2 rounded-lg bg-sunken px-3 py-2">
                <dt className="font-bold">{KEY_LABEL[k] ?? k}:</dt>
                <dd className="min-w-0 break-words">{show(v)}</dd>
              </div>
            ))}
          </dl>
        ) : diff.length === 0 ? (
          <p className="text-soft">تفاوتی بین مقادیر قبل و بعد وجود ندارد.</p>
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[28rem] text-sm">
              <caption className="sr-only">خلاصه تفاوت‌ها</caption>
              <thead className="text-soft"><tr><th scope="col" className="px-3 py-2 text-start">فیلد</th><th scope="col" className="px-3 py-2 text-start">قبل</th><th scope="col" className="px-3 py-2 text-start">بعد</th></tr></thead>
              <tbody className="divide-y divide-line">
                {diff.map((d) => (
                  <tr key={d.key}>
                    <th scope="row" className="px-3 py-2 text-start font-bold">{KEY_LABEL[d.key] ?? d.key}</th>
                    <td className="break-words bg-danger-soft/50 px-3 py-2">{show(d.before)}</td>
                    <td className="break-words bg-success-soft/60 px-3 py-2">{show(d.after)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </>
  );
}
