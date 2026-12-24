"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

/** مودال مبتنی بر <dialog> بومی: تله فوکوس، بستن با Esc و کلیک روی پس‌زمینه. */
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="modal-title"
      className={"m-auto w-[calc(100%-2rem)] rounded-2xl border border-line bg-surface p-0 text-ink shadow-lift " + (wide ? "max-w-3xl" : "max-w-md")}
    >
      {open && (
        <div className="max-h-[85vh] overflow-y-auto p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <h2 id="modal-title" className="text-xl font-extrabold">{title}</h2>
            <button type="button" onClick={onClose} aria-label="بستن" className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg hover:bg-sunken">
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
