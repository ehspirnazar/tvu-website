"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Send, Undo2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Alert, Textarea } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { reviewNewsAction, submitNewsForReviewAction } from "@/lib/actions/news.actions";
import { reviewEntryAction, submitEntryForReviewAction } from "@/lib/actions/content.actions";
import type { ContentKind } from "@/lib/content/kinds";
import type { NewsStatus } from "@/models/enums";
import { NEWS_STATUS_LABELS } from "@/lib/news/workflow";

type Decision = "APPROVE" | "REJECT" | "REQUEST_CHANGES";
type NoteModal = "REJECT" | "REQUEST_CHANGES";
export type WorkflowSection = "NEWS" | "ANNOUNCEMENTS" | "EVENTS";

const ENTITY_LABEL: Record<WorkflowSection, string> = {
  NEWS: "خبر",
  ANNOUNCEMENTS: "اطلاعیه",
  EVENTS: "رویداد",
};

const SECTION_KIND: Record<WorkflowSection, ContentKind | null> = {
  NEWS: null,
  ANNOUNCEMENTS: "announcements",
  EVENTS: "events",
};

/**
 * پنل گردش کاری محتوا (خبر/اطلاعیه/رویداد): ارسال برای بررسی (نویسنده/مدیر ارشد) و
 * تأیید/انتشار، رد یا درخواست اصلاح (بررسی‌کننده: ویرایشگر/مدیر ارشد/مدیر با مجوز بخش).
 * تمام مجوزها سمت سرور در اکشن‌ها دوباره بررسی می‌شوند؛ این پرچم‌ها فقط نمای UI را کنترل می‌کنند.
 */
export function ContentWorkflowPanel({
  section,
  id,
  status,
  reviewNote,
  canSubmit,
  canReview,
}: {
  section: WorkflowSection;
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

  const entity = ENTITY_LABEL[section];
  const kind = SECTION_KIND[section];
  const statusTestId = section === "NEWS" ? "news-status" : "content-status";

  const submit = () =>
    start(async () => {
      const res = kind ? await submitEntryForReviewAction(kind, id) : await submitNewsForReviewAction(id);
      if (res.ok) {
        toast.success(res.message ?? `${entity} برای بررسی ارسال شد.`);
        router.refresh();
      } else {
        toast.error(res.message ?? "ارسال انجام نشد.");
      }
    });

  const review = (decision: Decision, decisionNote?: string) =>
    start(async () => {
      const res = kind ? await reviewEntryAction(kind, id, decision, decisionNote) : await reviewNewsAction(id, decision, decisionNote);
      if (res.ok) {
        toast.success(res.message ?? "بررسی ثبت شد.");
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
      setNoteError(modal === "REJECT" ? `دلیل رد ${entity} را بنویسید.` : `دلیل درخواست اصلاح ${entity} را بنویسید.`);
      return;
    }
    review(modal, note.trim());
  };

  return (
    <section aria-label="گردش کاری" className="mb-8 space-y-4 rounded-[var(--radius-card)] border border-line bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-bold">
          وضعیت گردش کاری: <span data-testid={statusTestId}>{NEWS_STATUS_LABELS[status]}</span>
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
                رد {entity}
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

      <Modal open={modal !== null} onClose={closeModal} title={modal === "REJECT" ? `رد ${entity}` : `درخواست اصلاح ${entity}`}>
        <p className="mb-3 text-sm leading-7 text-soft">
          {modal === "REJECT"
            ? `دلیل رد ${entity} را بنویسید؛ این متن برای نویسنده نمایش داده می‌شود.`
            : `مواردی که نیاز به اصلاح دارد بنویسید؛ ${entity} به پیش‌نویس برمی‌گردد و نویسنده می‌تواند دوباره آن را ارسال کند.`}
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
            {pending ? "در حال ثبت…" : modal === "REJECT" ? `ثبت رد ${entity}` : "ثبت درخواست اصلاح"}
          </Button>
        </div>
      </Modal>
    </section>
  );
}
