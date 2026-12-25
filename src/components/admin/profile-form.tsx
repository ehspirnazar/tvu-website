"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { Alert, Field, Input } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { profileSchema, type ProfileInput } from "@/lib/validations/profile";
import { updateProfileAction } from "@/lib/actions/profile.actions";

export function ProfileForm({ username, email, passwordRequired = false }: { username: string; email: string; passwordRequired?: boolean }) {
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: { username, email, currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    setSaved(false);
    const res = await updateProfileAction(values);
    if (res.ok) {
      toast.success(res.message ?? "ذخیره شد.");
      setSaved(true);
      reset({ ...getValues(), currentPassword: "", newPassword: "", confirmPassword: "" });
      return;
    }
    if (res.fieldErrors) for (const [k, v] of Object.entries(res.fieldErrors)) setError(k as keyof ProfileInput, { message: v });
    setFormError(res.message ?? null);
  });

  const e = (k: keyof ProfileInput) => errors[k]?.message as string | undefined;
  const d = (k: keyof ProfileInput) => (errors[k] ? { "aria-describedby": `${k}-error` } : {});

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      {formError && <Alert tone="danger">{formError}</Alert>}
      {saved && <Alert tone="success">اطلاعات حساب ذخیره شد.</Alert>}

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="نام کاربری" htmlFor="username" error={e("username")} hint="حروف انگلیسی، عدد و _ . -" required>
          <Input id="username" autoComplete="username" dir="ltr" className="text-start" invalid={!!errors.username} {...d("username")} {...register("username")} />
        </Field>
        <Field label="ایمیل" htmlFor="email" error={e("email")} required>
          <Input id="email" type="email" autoComplete="email" dir="ltr" className="text-start" invalid={!!errors.email} {...d("email")} {...register("email")} />
        </Field>
      </div>

      <fieldset className="space-y-5 rounded-[var(--radius-card)] border border-line p-5">
        <legend className="px-2 text-sm font-extrabold">{passwordRequired ? "تغییر رمز عبور (الزامی در اولین ورود)" : "تغییر رمز عبور (اختیاری)"}</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            label="رمز عبور جدید"
            htmlFor="newPassword"
            error={e("newPassword")}
            hint={passwordRequired ? "برای دسترسی به بخش‌های پنل، تعیین رمز جدید الزامی است." : "حداقل ۱۰ کاراکتر، شامل حرف و عدد. برای تغییر ندادن، خالی بگذارید."}
          >
            <Input id="newPassword" type="password" autoComplete="new-password" dir="ltr" className="text-start" invalid={!!errors.newPassword} {...d("newPassword")} {...register("newPassword")} />
          </Field>
          <Field label="تکرار رمز جدید" htmlFor="confirmPassword" error={e("confirmPassword")}>
            <Input id="confirmPassword" type="password" autoComplete="new-password" dir="ltr" className="text-start" invalid={!!errors.confirmPassword} {...d("confirmPassword")} {...register("confirmPassword")} />
          </Field>
        </div>
      </fieldset>

      <Field label="رمز عبور فعلی" htmlFor="currentPassword" error={e("currentPassword")} hint="برای تأیید هر تغییر در حساب لازم است." required>
        <Input id="currentPassword" type="password" autoComplete="current-password" dir="ltr" className="max-w-md text-start" invalid={!!errors.currentPassword} {...d("currentPassword")} {...register("currentPassword")} />
      </Field>

      <Button type="submit" size="lg" disabled={isSubmitting}>
        <Save className="size-5" aria-hidden="true" />
        {isSubmitting ? "در حال ذخیره…" : "ذخیره تغییرات"}
      </Button>
    </form>
  );
}
