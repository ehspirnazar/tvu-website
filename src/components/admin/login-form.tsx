"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { Alert, Field, Input } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { loginSchema, type LoginInput } from "@/lib/validations/auth";
import { loginAction } from "@/lib/actions/auth.actions";

export function LoginForm({ passwordChanged }: { passwordChanged?: boolean }) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [show, setShow] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema), defaultValues: { identifier: "", password: "" } });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    const res = await loginAction(values);
    if (res.ok) {
      router.replace(res.data?.mustChangePassword ? "/admin/profile" : "/admin/dashboard");
      router.refresh();
      return;
    }
    if (res.fieldErrors) {
      for (const [k, v] of Object.entries(res.fieldErrors)) setError(k as keyof LoginInput, { message: v });
    }
    setServerError(res.message ?? null);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {passwordChanged && <Alert tone="success">رمز عبور تغییر کرد. با رمز جدید وارد شوید.</Alert>}
      {serverError && <Alert tone="danger">{serverError}</Alert>}
      <Field label="نام کاربری یا ایمیل" htmlFor="identifier" error={errors.identifier?.message} required>
        <Input id="identifier" autoComplete="username" dir="ltr" className="text-start" invalid={!!errors.identifier} aria-describedby={errors.identifier ? "identifier-error" : undefined} {...register("identifier")} />
      </Field>
      <Field label="رمز عبور" htmlFor="password" error={errors.password?.message} required>
        <div className="relative">
          <Input id="password" type={show ? "text" : "password"} autoComplete="current-password" dir="ltr" className="pe-11 text-start" invalid={!!errors.password} aria-describedby={errors.password ? "password-error" : undefined} {...register("password")} />
          <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "پنهان کردن رمز" : "نمایش رمز"} className="absolute end-2 top-2 inline-flex size-7 items-center justify-center rounded-md text-soft hover:text-ink">
            {show ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
          </button>
        </div>
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
        <LogIn className="size-5" aria-hidden="true" />
        {isSubmitting ? "در حال ورود…" : "ورود به پنل"}
      </Button>
    </form>
  );
}
