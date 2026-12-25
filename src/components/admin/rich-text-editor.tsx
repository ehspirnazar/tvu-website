"use client";

import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Strikethrough,
  Underline,
  Undo2,
  Unlink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { cn } from "@/lib/utils/cn";
import { normalizeLinkHref } from "@/lib/content/link";

type RichTextEditorProps = {
  value: string;
  onChange: (html: string) => void;
  onBlur?: () => void;
  id?: string;
  invalid?: boolean;
  describedBy?: string;
  ariaLabel?: string;
};

function ToolButton({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      // جلوگیری از خارج شدن انتخاب متن از ویرایشگر هنگام کلیک روی ابزار
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        "inline-flex size-9 shrink-0 items-center justify-center rounded-lg border text-ink transition-colors disabled:cursor-not-allowed disabled:opacity-45",
        active
          ? "border-teal/50 bg-teal-soft text-teal"
          : "border-transparent hover:border-line hover:bg-sunken",
      )}
    >
      {children}
    </button>
  );
}

/**
 * ویرایشگر متن غنی مبتنی بر Tiptap با رندر ایمن برای SSR (immediatelyRender: false).
 * خروجی HTML در سمت سرور دوباره پاک‌سازی می‌شود؛ اینجا فقط تجربه ویرایش فراهم می‌شود.
 */
export function RichTextEditor({
  value,
  onChange,
  onBlur,
  id = "content",
  invalid,
  describedBy,
  ariaLabel = "متن کامل",
}: RichTextEditorProps) {
  const onChangeRef = useRef(onChange);
  const onBlurRef = useRef(onBlur);
  useEffect(() => {
    onChangeRef.current = onChange;
    onBlurRef.current = onBlur;
  });

  const [linkOpen, setLinkOpen] = useState(false);
  const [linkValue, setLinkValue] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: {
          openOnClick: false,
          autolink: true,
          linkOnPaste: true,
          protocols: ["http", "https", "mailto", "tel"],
          HTMLAttributes: { rel: "noopener noreferrer nofollow", target: "_blank" },
        },
        codeBlock: false,
        horizontalRule: false,
      }),
    ],
    content: value || "",
    editorProps: {
      attributes: {
        id,
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": ariaLabel,
        dir: "rtl",
        class: "rte-content",
      },
    },
    onUpdate: ({ editor: e }) => {
      onChangeRef.current(e.isEmpty ? "" : e.getHTML());
    },
    onBlur: () => {
      onBlurRef.current?.();
    },
  });

  // همگام‌سازی مقدار کنترل‌شده از بیرون (مثلاً بازنشانی فرم) بدون ایجاد حلقه به‌روزرسانی.
  useEffect(() => {
    if (!editor) return;
    const current = editor.isEmpty ? "" : editor.getHTML();
    if (value !== current) {
      editor.commands.setContent(value || "", { emitUpdate: false });
    }
  }, [editor, value]);

  useEffect(() => {
    const dom = editor?.view.dom;
    if (!dom) return;
    if (invalid) dom.setAttribute("aria-invalid", "true");
    else dom.removeAttribute("aria-invalid");
    if (describedBy) dom.setAttribute("aria-describedby", describedBy);
    else dom.removeAttribute("aria-describedby");
  }, [editor, invalid, describedBy]);

  const state = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e
        ? {
            bold: e.isActive("bold"),
            italic: e.isActive("italic"),
            underline: e.isActive("underline"),
            strike: e.isActive("strike"),
            h2: e.isActive("heading", { level: 2 }),
            h3: e.isActive("heading", { level: 3 }),
            bulletList: e.isActive("bulletList"),
            orderedList: e.isActive("orderedList"),
            blockquote: e.isActive("blockquote"),
            link: e.isActive("link"),
            linkHref: (e.getAttributes("link").href as string | undefined) ?? "",
            canUndo: e.can().undo(),
            canRedo: e.can().redo(),
          }
        : null,
  });

  const openLinkBar = () => {
    if (!editor) return;
    setLinkValue(state?.linkHref ?? "");
    setLinkError(null);
    setLinkOpen(true);
  };

  const applyLink = () => {
    if (!editor) return;
    const href = normalizeLinkHref(linkValue);
    if (!href) {
      setLinkError("نشانی پیوند باید با https://، http://، mailto:، tel: یا / شروع شود.");
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    setLinkOpen(false);
    setLinkError(null);
  };

  const removeLink = () => {
    if (!editor) return;
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    setLinkOpen(false);
    setLinkError(null);
  };

  const ready = !!editor;

  return (
    <div
      className={cn(
        "rte overflow-hidden rounded-[var(--radius-md)] border bg-surface transition-[border-color,box-shadow]",
        invalid ? "border-danger" : "border-line focus-within:border-[var(--ring)] focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ring)_22%,transparent)]",
      )}
    >
      <div role="toolbar" aria-label="ابزارهای قالب‌بندی متن" className="rte-toolbar">
        <div className="flex flex-wrap items-center gap-0.5">
          <ToolButton label="پررنگ" active={state?.bold} disabled={!ready} onClick={() => editor?.chain().focus().toggleBold().run()}>
            <Bold className="size-4" aria-hidden="true" />
          </ToolButton>
          <ToolButton label="مورب" active={state?.italic} disabled={!ready} onClick={() => editor?.chain().focus().toggleItalic().run()}>
            <Italic className="size-4" aria-hidden="true" />
          </ToolButton>
          <ToolButton label="زیرخط" active={state?.underline} disabled={!ready} onClick={() => editor?.chain().focus().toggleUnderline().run()}>
            <Underline className="size-4" aria-hidden="true" />
          </ToolButton>
          <ToolButton label="خط‌خورده" active={state?.strike} disabled={!ready} onClick={() => editor?.chain().focus().toggleStrike().run()}>
            <Strikethrough className="size-4" aria-hidden="true" />
          </ToolButton>
        </div>
        <span className="rte-sep" aria-hidden="true" />
        <div className="flex flex-wrap items-center gap-0.5">
          <ToolButton
            label="زیرعنوان (سطح دو)"
            active={state?.h2}
            disabled={!ready}
            onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
          >
            <Heading2 className="size-4" aria-hidden="true" />
          </ToolButton>
          <ToolButton
            label="زیرعنوان (سطح سه)"
            active={state?.h3}
            disabled={!ready}
            onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
          >
            <Heading3 className="size-4" aria-hidden="true" />
          </ToolButton>
          <ToolButton
            label="فهرست نشانه‌دار"
            active={state?.bulletList}
            disabled={!ready}
            onClick={() => editor?.chain().focus().toggleBulletList().run()}
          >
            <List className="size-4" aria-hidden="true" />
          </ToolButton>
          <ToolButton
            label="فهرست شماره‌دار"
            active={state?.orderedList}
            disabled={!ready}
            onClick={() => editor?.chain().focus().toggleOrderedList().run()}
          >
            <ListOrdered className="size-4" aria-hidden="true" />
          </ToolButton>
          <ToolButton
            label="نقل‌قول"
            active={state?.blockquote}
            disabled={!ready}
            onClick={() => editor?.chain().focus().toggleBlockquote().run()}
          >
            <Quote className="size-4" aria-hidden="true" />
          </ToolButton>
        </div>
        <span className="rte-sep" aria-hidden="true" />
        <div className="flex flex-wrap items-center gap-0.5">
          <ToolButton label="افزودن پیوند" active={state?.link} disabled={!ready} onClick={openLinkBar}>
            <Link2 className="size-4" aria-hidden="true" />
          </ToolButton>
          <ToolButton
            label="حذف پیوند"
            disabled={!ready || !state?.link}
            onClick={removeLink}
          >
            <Unlink className="size-4" aria-hidden="true" />
          </ToolButton>
        </div>
        <span className="rte-sep" aria-hidden="true" />
        <div className="flex flex-wrap items-center gap-0.5">
          <ToolButton
            label="واگرد"
            disabled={!ready || !state?.canUndo}
            onClick={() => editor?.chain().focus().undo().run()}
          >
            <Undo2 className="size-4" aria-hidden="true" />
          </ToolButton>
          <ToolButton
            label="ازنو"
            disabled={!ready || !state?.canRedo}
            onClick={() => editor?.chain().focus().redo().run()}
          >
            <Redo2 className="size-4" aria-hidden="true" />
          </ToolButton>
        </div>
      </div>

      {linkOpen && (
        <div className="flex flex-wrap items-center gap-2 border-t border-line bg-sunken px-3 py-2">
          <label htmlFor={`${id}-link`} className="sr-only">
            نشانی پیوند
          </label>
          <Input
            id={`${id}-link`}
            dir="ltr"
            value={linkValue}
            onChange={(e) => {
              setLinkValue(e.target.value);
              setLinkError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                applyLink();
              }
              if (e.key === "Escape") {
                e.preventDefault();
                setLinkOpen(false);
              }
            }}
            placeholder="https://example.com"
            className="h-9 min-w-0 flex-1 basis-48 text-xs"
            invalid={!!linkError}
            autoFocus
          />
          <Button type="button" size="sm" onClick={applyLink}>
            {state?.link ? "به‌روزرسانی پیوند" : "درج پیوند"}
          </Button>
          {state?.link && (
            <Button type="button" size="sm" variant="secondary" onClick={removeLink}>
              حذف پیوند
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              setLinkOpen(false);
              setLinkError(null);
            }}
          >
            انصراف
          </Button>
          {linkError && (
            <p role="alert" className="w-full text-xs font-medium text-danger">
              {linkError}
            </p>
          )}
        </div>
      )}

      <EditorContent editor={editor} />
    </div>
  );
}
