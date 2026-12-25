"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Resolver } from "react-hook-form";
import { toast } from "sonner";
import { Save, UserPlus } from "lucide-react";
import { Alert, Field, Input, Select } from "@/components/ui/form";
import { Button, ButtonLink } from "@/components/ui/button";
import { ASSIGNABLE_PERMISSIONS, PERMISSION_LABELS, ROLE_LABELS } from "@/lib/auth/permissions";
import { MANAGEABLE_ROLES, createUserSchema, updateUserSchema } from "@/lib/validations/user";
import { createUserAction, updateUserAction } from "@/lib/actions/user.actions";

export type UserFormValues = {
  username: string;
  email: string;
  role: (typeof MANAGEABLE_ROLES)[number];
  permissions: string[];
  isActive: boolean;
  password: string;
  newPassword: string;
};

export function UserForm({
  mode,
  id,
  defaultValues,
}: {
  mode: "create" | "edit";
  id?: string;
  defaultValues: UserFormValues;
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<UserFormValues>({
    // اسکیمای create فاقد newPassword و اسکیمای update فاقد password است؛ هر فرم تنها فیلد حالت خودش را ثبت می‌کند،
    // پس مقدار واقعی همیشه با اسکیمای فعال سازگار است (کست از unknown به‌دلیل تفاوت ساختاری تایپ‌ها).
    resolver: zodResolver(mode === "create" ? createUserSchema : updateUserSchema) as unknown as Resolver<UserFormValues>,
    defaultValues,
  });

  const role = useWatch({ control, name: "role" });
  const showPermissions = role === "ADMIN";

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const res = mode === "create" ? await createUserAction(values) : await updateUserAction(id!, values);
    if (res.ok) {
      toast.success(res.message ?? "ذخیره شد.");
      router.push("/admin/users");
      router.refresh();
      return;
    }
    if (res.fieldErrors) for (const [k, v] of Object.entries(res.fieldErrors)) setError(k as keyof UserFormValues, { message: v });
    setFormError(res.message ?? null);
    if (res.message) toast.error(res.message);
  });

  const e = (k: keyof UserFormValues) => errors[k]?.message as string | undefined;
  const a = (k: keyof UserFormValues) => (errors[k] ? { "aria-describedby": `${k}-error` } : {});

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-3xl space-y-6">
      {formError && <Alert tone="danger">{formError}</Alert>}

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="نام کاربری" htmlFor="username" error={e("username")} hint="حروف انگلیسی، عدد و علامت‌های «_ . -»." required>
          <Input id="username" dir="ltr" className="text-start" invalid={!!errors.username} {...a("username")} {...register("username")} />
        </Field>
        <Field label="ایمیل" htmlFor="email" error={e("email")} required>
          <Input id="email" type="email" dir="ltr" className="text-start" invalid={!!errors.email} {...a("email")} {...register("email")} />
        </Field>
      </div>

      <div className="grid items-end gap-5 sm:grid-cols-2">
        <Field label="نقش" htmlFor="role" error={e("role")} required>
          <Select id="role" invalid={!!errors.role} {...register("role")}>
            {MANAGEABLE_ROLES.map((r) => (
              <option key={r} value={r}>{ROLE_LABELS[r]}</option>
            ))}
          </Select>
        </Field>
        <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line p-3">
          <input type="checkbox" className="mt-1.5 size-4 accent-[var(--teal)]" {...register("isActive")} />
          <span>
            <span className="block text-sm font-bold">حساب فعال</span>
            <span className="block text-xs text-soft">با غیرفعال‌سازی، نشست‌های کاربر بلافاصله نامعتبر می‌شود.</span>
          </span>
        </label>
      </div>

      {showPermissions && (
        <fieldset className="space-y-3 rounded-[var(--radius-card)] border border-line bg-surface p-5">
          <legend className="px-2 text-sm font-extrabold">مجوزهای واگذارشده (نقش «مدیر»)</legend>
          <p className="text-xs text-soft">فقط مجوزهای انتخاب‌شده برای این کاربر مؤثرند.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {ASSIGNABLE_PERMISSIONS.map((p) => (
              <label key={p} className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-line px-3 py-2 text-sm">
                <input type="checkbox" value={p} className="size-4 accent-[var(--teal)]" {...register("permissions")} />
                {PERMISSION_LABELS[p]}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {mode === "create" ? (
        <Field label="رمز عبور اولیه" htmlFor="password" error={e("password")} hint="حداقل ۱۰ کاراکتر، شامل حرف و عدد. کاربر پس از اولین ورود باید این رمز را تغییر دهد." required>
          <Input id="password" type="password" dir="ltr" className="text-start" invalid={!!errors.password} {...a("password")} {...register("password")} />
        </Field>
      ) : (
        <Field label="بازنشانی رمز عبور" htmlFor="newPassword" error={e("newPassword")} hint="خالی بگذارید تا رمز تغییر نکند. با تنظیم رمز، همه نشست‌های کاربر باطل و تغییر رمز برایش الزام می‌شود.">
          <Input id="newPassword" type="password" dir="ltr" className="text-start" invalid={!!errors.newPassword} {...a("newPassword")} {...register("newPassword")} />
        </Field>
      )}

      <div className="flex flex-wrap gap-3">
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {mode === "create" ? <UserPlus className="size-5" aria-hidden="true" /> : <Save className="size-5" aria-hidden="true" />}
          {isSubmitting ? "در حال ذخیره…" : mode === "create" ? "ایجاد کاربر" : "ذخیره تغییرات"}
        </Button>
        <ButtonLink href="/admin/users" variant="secondary" size="lg">انصراف</ButtonLink>
      </div>
    </form>
  );
}
