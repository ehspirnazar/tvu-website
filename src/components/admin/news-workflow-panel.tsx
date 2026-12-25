"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Send, Undo2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Alert, Textarea } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { reviewNewsAction, submitNewsForReviewAction } from "@/lib/actions/news.actions";
import type { NewsStatus } from "@/models/enums";
import { NEWS_STATUS_LABELS } from "@/lib/news/workflow";

type Decision = "APPROVE" | "REJECT" | "REQUEST_CHANGES";
type NoteModal = "REJECT" | "REQUEST_CHANGES";

/**
 * پنل گردش کاری خبر: ارسال برای بررسی (نویسنده/مدیر ارشد) و
 * تأیید/انتشار، رد یا درخواست اصلاح (بررسی‌کننده: ویرایشگر/مدیر ارشد/مدیر با مجوز خبر).
 * تمام مجوزها سمت سرور در اکشن‌ها دوباره بررسی می‌شوند؛ این پرچم‌ها فقط نمای UI را کنترل می‌کنند.
 */
export function NewsWorkflowPanel({
  id,
  status,
  reviewNote,
  canSubmit,
  canReview,
}: {
  id: string;
  status: NewsStatus;
  reviewNote: string | null;
  canSubmit: boolean;
  canReview: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [modal, setModal] = useState<NoteModal | null>(null);
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);

  const submit = () =>
    start(async () => {
      const res = await submitNewsForReviewAction(id);
      if (res.ok) {
        toast.success(res.message ?? "خبر برای بررسی ارسال شد.");
        router.refresh();
      } else {
        toast.error(res.message ?? "ارسال انجام نشد.");
      }
    });

  const review = (decision: Decision, decisionNote?: string) =>
    start(async () => {
      const res = await reviewNewsAction(id, decision, decisionNote);
      if (res.ok) {
        toast.success(res.message ?? "بررسی خبر ثبت شد.");
        setModal(null);
        setNote("");
        setNoteError(null);
        router.refresh();
      } else {
        toast.error(res.message ?? "ثبت بررسی انجام نشد.");
      }
    });

  const closeModal = () => {
    if (pending) return;
    setModal(null);
    setNote("");
    setNoteError(null);
  };

  const confirmNoteModal = () => {
    if (!modal) return;
    if (note.trim().length < 3) {
      setNoteError(modal === "REJECT" ? "دلیل رد خبر را بنویسید." : "دلیل درخواست اصلاح را بنویسید.");
      return;
    }
    review(modal, note.trim());
  };

  return (
    <section aria-label="گردش کاری خبر" className="mb-8 space-y-4 rounded-[var(--radius-card)] border border-line bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-bold">
          وضعیت گردش کاری: <span data-testid="news-status">{NEWS_STATUS_LABELS[status]}</span>
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {canSubmit && (status === "DRAFT" || status === "REJECTED") && (
            <Button type="button" variant="primary" onClick={submit} disabled={pending}>
              <Send className="size-4" aria-hidden="true" />
              {pending ? "در حال ارسال…" : "ارسال برای بررسی"}
            </Button>
          )}
          {canReview && status === "PENDING_REVIEW" && (
            <>
              <Button type="button" variant="primary" onClick={() => review("APPROVE")} disabled={pending}>
                <CheckCircle2 className="size-4" aria-hidden="true" />
                تأیید و انتشار
              </Button>
              <Button type="button" variant="amber" onClick={() => setModal("REQUEST_CHANGES")} disabled={pending}>
                <Undo2 className="size-4" aria-hidden="true" />
                درخواست اصلاح
              </Button>
              <Button type="button" variant="danger" onClick={() => setModal("REJECT")} disabled={pending}>
                <XCircle className="size-4" aria-hidden="true" />
                رد خبر
              </Button>
            </>
          )}
        </div>
      </div>

      {reviewNote && (
        <Alert tone="danger">
          <span className="block font-bold">یادداشت بررسی‌کننده:</span>
          <span className="block whitespace-pre-line">{reviewNote}</span>
        </Alert>
      )}

      <Modal open={modal !== null} onClose={closeModal} title={modal === "REJECT" ? "رد خبر" : "درخواست اصلاح خبر"}>
        <p className="mb-3 text-sm leading-7 text-soft">
          {modal === "REJECT"
            ? "دلیل رد خبر را بنویسید؛ این متن برای نویسنده نمایش داده می‌شود."
            : "مواردی که نیاز به اصلاح دارد بنویسید؛ خبر به پیش‌نویس برمی‌گردد و نویسنده می‌تواند دوباره آن را ارسال کند."}
        </p>
        <label htmlFor="review-note" className="mb-1.5 block text-sm font-semibold">
          یادداشت بررسی‌کننده <span className="text-danger" aria-hidden="true">*</span>
        </label>
        <Textarea
          id="review-note"
          rows={4}
          value={note}
          onChange={(e) => {
            setNote(e.target.value);
            if (noteError) setNoteError(null);
          }}
          invalid={!!noteError}
          aria-describedby={noteError ? "review-note-error" : undefined}
        />
        {noteError && (
          <p id="review-note-error" role="alert" className="mt-1.5 text-sm font-medium text-danger">
            {noteError}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={closeModal} disabled={pending}>
            انصراف
          </Button>
          <Button
            type="button"
            variant={modal === "REJECT" ? "danger" : "primary"}
            onClick={confirmNoteModal}
            disabled={pending}
          >
            {pending ? "در حال ثبت…" : modal === "REJECT" ? "ثبت رد خبر" : "ثبت درخواست اصلاح"}
          </Button>
        </div>
      </Modal>
    </section>
  );
}
