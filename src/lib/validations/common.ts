import { z } from "zod";

export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; message?: string; code?: string; fieldErrors?: Record<string, string> };

export function zodFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.map(String).join(".") : "_form";
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}

/** قانون رمز عبور: حداقل ۱۰ کاراکتر، دست‌کم یک حرف و یک عدد. */
export const passwordRule = z
  .string()
  .min(10, "رمز عبور باید دست‌کم ۱۰ کاراکتر باشد.")
  .max(128, "رمز عبور نباید بیشتر از ۱۲۸ کاراکتر باشد.")
  .regex(/\p{L}/u, "رمز عبور باید دست‌کم یک حرف داشته باشد.")
  .regex(/[0-9۰-۹]/, "رمز عبور باید دست‌کم یک عدد داشته باشد.");
